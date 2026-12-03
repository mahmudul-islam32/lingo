/**
 * The sync line of Profile's account card (PLT-016 criterion 3), as a pure function of the
 * session and the sync engine snapshot.
 */
import type { SessionStatus } from "@/features/auth";
import type { SyncStatusView } from "@/lib/sync";

export type SyncLineKind = "saved" | "saving" | "offline" | "paused" | "expired";

export interface SyncLine {
  kind: SyncLineKind;
  text: string;
}

export const ALL_SAVED = "All progress saved";
export const SAVING = "Saving…";
export const SYNC_PAUSED = "Sync paused. We'll try again soon.";
export const LOG_IN_AGAIN = "Log in again to keep syncing.";

/**
 * Offline with something pending (FIX-017): the number of lesson results, or "Your
 * changes" when only settings, profile or hearts changes wait. Never "0 results".
 */
export function offlineText(pendingResults: number): string {
  if (pendingResults <= 0) return "You're offline. Your changes will sync when you're back online.";
  const n = pendingResults === 1 ? "1 result" : `${pendingResults} results`;
  return `You're offline. ${n} will sync when you're back online.`;
}

/**
 * First match wins: an expired session; offline with pending records; a paused (error)
 * engine; records still to send; else everything saved. Routine 60 s rounds with an empty
 * queue stay "All progress saved", so the live region only speaks on a real change.
 */
export function syncLine(
  session: SessionStatus,
  sync: Pick<SyncStatusView, "status" | "pendingCount" | "pendingTotal" | "paused">,
): SyncLine {
  if (session === "expired" || sync.paused === "session-expired") {
    return { kind: "expired", text: LOG_IN_AGAIN };
  }
  if (sync.status === "offline" && sync.pendingTotal > 0) {
    return { kind: "offline", text: offlineText(sync.pendingCount) };
  }
  if (sync.status === "error") return { kind: "paused", text: SYNC_PAUSED };
  if (sync.pendingTotal > 0) return { kind: "saving", text: SAVING };
  return { kind: "saved", text: ALL_SAVED };
}
