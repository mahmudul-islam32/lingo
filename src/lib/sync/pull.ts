/**
 * The pull half of the sync engine (PLT-015, ADR-020 §6). Runs after every push round,
 * after the guest migration and at log-in.
 *
 * - Lesson results after the `(created_at, id)` cursor, 1,000 a page, until a page is not
 *   full. One-row facts with `server_updated_at` after their cursor.
 * - Every row is mapped back and parsed with its contract schema; an invalid row is skipped
 *   and reported once, and the rest continues.
 * - Merge: results are a union by id (a local result is never updated or deleted); settings,
 *   profile and hearts are last-write-wins by `updatedAt`, but a newer local record that is
 *   still pending is kept (it will be pushed). A tie takes the remote record.
 * - The cursors are written in the same transaction as the merge, so a failed pull leaves
 *   them as they were.
 */
import {
  HeartsStateSchema,
  LessonResultSchema,
  ProfileSchema,
  SettingsSchema,
  SyncQueueRecordSchema,
  normalizeGoalPlans,
  type LessonResult,
  type SyncPullCursors,
} from "@/contracts";
import { CURRENT_KEY, type LocalSession, type StoreTx } from "@/lib/offline";
import {
  fromHeartsRow,
  fromLessonResultRow,
  fromProfileRow,
  fromSettingsRow,
  serverInstant,
  type OneRowTable,
} from "./mapping";
import { readSyncMeta, writeSyncMeta } from "./meta";
import type { SyncTransport } from "./transport";

/** PostgREST `max_rows` (`supabase/config.toml`): a full page means there may be more. */
export const PULL_PAGE_SIZE = 1000;

export const EMPTY_CURSORS: SyncPullCursors = {
  lessonResults: null,
  profile: null,
  settings: null,
  hearts: null,
};

export type PullOutcome = "ok" | "changed" | "failed" | "unauthorized";

export interface PullDeps {
  now?: () => Date;
  /** An invalid remote row (logged once per id, never its content). */
  report?: (table: string, id: string, issues: number) => void;
}

const ONE_ROW: { table: OneRowTable; kind: "settings" | "profile" | "hearts" }[] = [
  { table: "profiles", kind: "profile" },
  { table: "settings", kind: "settings" },
  { table: "hearts_state", kind: "hearts" },
];

const reported = new Set<string>();

function defaultReport(table: string, id: string, issues: number) {
  const key = `${table}:${id}`;
  if (reported.has(key)) return;
  reported.add(key);
  console.warn("[sync] skipped an invalid remote row", { table, id, issues });
}

async function pendingNewerLocal(
  tx: StoreTx,
  kind: "settings" | "profile" | "hearts",
  remoteUpdatedAt: string,
): Promise<boolean> {
  for (const row of await tx.getWhere("syncQueue", "kind", kind)) {
    const parsed = SyncQueueRecordSchema.safeParse(row);
    if (!parsed.success || parsed.data.status !== "pending") continue;
    const local = (parsed.data.payload as { updatedAt?: string }).updatedAt;
    if (local && Date.parse(local) > Date.parse(remoteUpdatedAt)) return true;
  }
  return false;
}

async function dropPending(tx: StoreTx, kind: "settings" | "profile" | "hearts") {
  for (const row of await tx.getWhere("syncQueue", "kind", kind)) {
    const parsed = SyncQueueRecordSchema.safeParse(row);
    if (parsed.success && parsed.data.status === "pending") {
      await tx.deleteRow("syncQueue", parsed.data.id);
    }
  }
}

/** Merges one one-row fact; `true` when the local record changed. */
async function mergeOneRow(
  tx: StoreTx,
  kind: "settings" | "profile" | "hearts",
  remote: { updatedAt: string } & Record<string, unknown>,
): Promise<boolean> {
  if (await pendingNewerLocal(tx, kind, remote.updatedAt)) return false;
  // Otherwise the remote record wins (ADR-020 §6), also over a newer local record that is
  // not pending any more (e.g. the empty profile a log-in on a fresh device starts with).
  const current = (await tx.get(kind, CURRENT_KEY)) as { updatedAt?: string } | undefined;
  await dropPending(tx, kind);
  if (
    kind === "profile" &&
    current &&
    typeof (current as { joinedAt?: unknown }).joinedAt === "string"
  ) {
    const localJoined = (current as { joinedAt: string }).joinedAt;
    if (Date.parse(localJoined) < Date.parse(remote.joinedAt as string)) {
      remote = { ...remote, joinedAt: localJoined };
    }
  }
  await tx.put(kind, CURRENT_KEY, remote);
  return JSON.stringify(current) !== JSON.stringify(remote);
}

export async function pullOnce(
  ctx: { local: LocalSession; userId: string; transport: SyncTransport },
  deps: PullDeps = {},
): Promise<PullOutcome> {
  const now = deps.now ?? (() => new Date());
  const report = deps.report ?? defaultReport;
  const { local, userId, transport } = ctx;
  let changed = false;

  const meta = await local.store.transaction("r", (tx) => readSyncMeta(tx));
  let cursors: SyncPullCursors = meta.pullCursors ?? EMPTY_CURSORS;

  // Lesson results, page by page.
  for (;;) {
    const answer = await transport.pullLessonResults(cursors.lessonResults, PULL_PAGE_SIZE);
    if (!answer.ok) return answer.kind === "unauthorized" ? "unauthorized" : "failed";
    const valid: LessonResult[] = [];
    let last = cursors.lessonResults;
    for (const row of answer.rows) {
      const createdAt = serverInstant(row.created_at);
      const id = typeof row.id === "string" ? row.id : null;
      if (createdAt && id) last = { createdAt, id };
      const parsed = LessonResultSchema.safeParse(fromLessonResultRow(row));
      if (parsed.success) valid.push(parsed.data);
      else report("lesson_results", id ?? "?", parsed.error.issues.length);
    }
    const next: SyncPullCursors = { ...cursors, lessonResults: last };
    const added = await local.store.transaction("rw", async (tx) => {
      let n = 0;
      for (const result of valid) {
        if (await tx.getRow("lessonResults", result.id)) continue;
        await tx.putRow("lessonResults", result);
        n += 1;
      }
      await writeSyncMeta(tx, { pullCursors: next });
      return n;
    });
    if (added > 0) changed = true;
    cursors = next;
    if (answer.rows.length < PULL_PAGE_SIZE) break;
  }

  // Profile, settings, hearts.
  for (const { table, kind } of ONE_ROW) {
    const answer = await transport.pullOneRow(table, cursors[kind]);
    if (!answer.ok) return answer.kind === "unauthorized" ? "unauthorized" : "failed";
    const row = answer.rows[0];
    if (!row) continue;
    const cursor = serverInstant(row.server_updated_at) ?? cursors[kind];
    const mapped =
      kind === "profile"
        ? ProfileSchema.safeParse(fromProfileRow(row, userId))
        : kind === "settings"
          ? SettingsSchema.safeParse(fromSettingsRow(row))
          : HeartsStateSchema.safeParse(fromHeartsRow(row));
    const next: SyncPullCursors = { ...cursors, [kind]: cursor };
    const merged = await local.store.transaction("rw", async (tx) => {
      let didChange = false;
      if (mapped.success) {
        const value =
          kind === "settings"
            ? normalizeGoalPlans(mapped.data as ReturnType<typeof SettingsSchema.parse>)
            : mapped.data;
        didChange = await mergeOneRow(tx, kind, value as { updatedAt: string });
      } else {
        report(table, userId, mapped.error.issues.length);
      }
      await writeSyncMeta(tx, { pullCursors: next });
      return didChange;
    });
    if (merged) changed = true;
    cursors = next;
  }

  await local.store.transaction("rw", (tx) =>
    writeSyncMeta(tx, { lastPullAt: now().toISOString() }),
  );
  return changed ? "changed" : "ok";
}
