/**
 * The network side of the sync engine (PLT-014), behind an interface so the engine is
 * unit-tested with a fake. The Supabase implementation uses PostgREST through the one
 * client: lesson results are inserted with `ignoreDuplicates` (`ON CONFLICT (id) DO
 * NOTHING`, a replayed id is a success); the one-row tables are upserted by `user_id`
 * (`merge-duplicates`; the server's `skip_stale_update` trigger keeps the newer row).
 */
import type { SupabaseClient } from "@/lib/supabase";
import { SYNC_TIMINGS } from "./config";
import type { LessonResultRow, OneRowTable } from "./mapping";

export type FailureKind = "network" | "timeout" | "server" | "unauthorized" | "rejected";

export type TransportResult =
  { ok: true } | { ok: false; kind: FailureKind; status: number; code: string | null };

export type PullAnswer =
  | { ok: true; rows: Record<string, unknown>[] }
  | { ok: false; kind: FailureKind; status: number; code: string | null };

/** Lesson-result cursor as sent to the server (`(created_at, id)`, ADR-020 §6). */
export interface ResultCursor {
  createdAt: string;
  id: string;
}

export interface SyncTransport {
  /** The signed-in user's id from the stored session (may refresh it), or `null`. */
  sessionUserId(): Promise<string | null>;
  /** Forces one token refresh after a 401 (ADR-020 §5). `false` when it failed. */
  refreshSession(): Promise<boolean>;
  insertLessonResults(rows: LessonResultRow[]): Promise<TransportResult>;
  upsertRow(table: OneRowTable, row: Record<string, unknown>): Promise<TransportResult>;
  /** Up to `limit` results after `cursor`, ordered by `(created_at, id)`. */
  pullLessonResults(cursor: ResultCursor | null, limit: number): Promise<PullAnswer>;
  /** The user's row of a one-row table when `server_updated_at` is after `cursor`. */
  pullOneRow(table: OneRowTable, cursor: string | null): Promise<PullAnswer>;
}

/** HTTP status → what the engine does with the record (ADR-020 §5 table). */
export function classify(status: number, code: string | null): TransportResult {
  if (status >= 200 && status < 300) return { ok: true };
  if (status === 0) return { ok: false, kind: "network", status, code };
  if (status === 401 || code === "PGRST301" || code === "PGRST303") {
    return { ok: false, kind: "unauthorized", status, code };
  }
  if (status === 408 || status === 429 || status >= 500) {
    return { ok: false, kind: "server", status, code };
  }
  return { ok: false, kind: "rejected", status, code };
}

interface PostgrestLike {
  error: { code?: string | null } | null;
  status: number;
}

async function withTimeout(
  run: (signal: AbortSignal) => PromiseLike<PostgrestLike>,
  timeoutMs: number,
): Promise<TransportResult> {
  return (await withTimeoutData(run, timeoutMs)).result;
}

async function withTimeoutData(
  run: (signal: AbortSignal) => PromiseLike<PostgrestLike & { data?: unknown }>,
  timeoutMs: number,
): Promise<{ result: TransportResult; data: unknown }> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  type Answer = { result: TransportResult; data: unknown };
  const timeout = new Promise<Answer>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve({ result: { ok: false, kind: "timeout", status: 0, code: null }, data: null });
    }, timeoutMs);
  });
  try {
    const answer = Promise.resolve(run(controller.signal)).then(
      ({ error, status, data }): Answer => ({
        result: controller.signal.aborted
          ? { ok: false, kind: "timeout", status: 0, code: null }
          : error
            ? classify(status, error.code ?? null)
            : classify(status || 200, null),
        data,
      }),
      (): Answer => ({ result: { ok: false, kind: "network", status: 0, code: null }, data: null }),
    );
    return await Promise.race([answer, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export function createSupabaseTransport(
  load: () => Promise<SupabaseClient | null>,
  timeoutMs: number = SYNC_TIMINGS.requestTimeoutMs,
): SyncTransport {
  return {
    async sessionUserId() {
      const client = await load();
      if (!client) return null;
      const { data } = await client.auth.getSession();
      return data.session?.user.id ?? null;
    },
    async refreshSession() {
      const client = await load();
      if (!client) return false;
      const { data, error } = await client.auth.refreshSession();
      return !error && Boolean(data.session);
    },
    async insertLessonResults(rows) {
      const client = await load();
      if (!client) return { ok: false, kind: "unauthorized", status: 401, code: null };
      return withTimeout(
        (signal) =>
          client
            .from("lesson_results")
            .upsert(rows, { onConflict: "id", ignoreDuplicates: true })
            .abortSignal(signal),
        timeoutMs,
      );
    },
    async upsertRow(table, row) {
      const client = await load();
      if (!client) return { ok: false, kind: "unauthorized", status: 401, code: null };
      return withTimeout(
        (signal) => client.from(table).upsert(row, { onConflict: "user_id" }).abortSignal(signal),
        timeoutMs,
      );
    },
    async pullLessonResults(cursor, limit) {
      const client = await load();
      if (!client) return { ok: false, kind: "unauthorized", status: 401, code: null };
      const { result, data } = await withTimeoutData((signal) => {
        let query = client.from("lesson_results").select("*");
        if (cursor) {
          // Reserved characters in values are quoted (PostgREST logic trees).
          query = query.or(
            `created_at.gt."${cursor.createdAt}",and(created_at.eq."${cursor.createdAt}",id.gt."${cursor.id}")`,
          );
        }
        return query
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .limit(limit)
          .abortSignal(signal);
      }, timeoutMs);
      return toPullAnswer(result, data);
    },
    async pullOneRow(table, cursor) {
      const client = await load();
      if (!client) return { ok: false, kind: "unauthorized", status: 401, code: null };
      const { result, data } = await withTimeoutData((signal) => {
        let query = client.from(table).select("*");
        if (cursor) query = query.gt("server_updated_at", cursor);
        return query.limit(1).abortSignal(signal);
      }, timeoutMs);
      return toPullAnswer(result, data);
    },
  };
}

function toPullAnswer(result: TransportResult, data: unknown): PullAnswer {
  if (!result.ok) return result;
  return { ok: true, rows: Array.isArray(data) ? (data as Record<string, unknown>[]) : [] };
}
