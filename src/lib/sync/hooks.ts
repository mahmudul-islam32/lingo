"use client";

/** React hooks over the app-wide sync engine (PLT-014 criterion 9, PLT-015 UX notes). */
import { useEffect, useState, useSyncExternalStore } from "react";
import type { LocalSyncEngine, SyncSnapshot } from "./engine";
import { getSyncEngine } from "./runtime";

const IDLE: SyncSnapshot = {
  status: "idle",
  pendingResults: 0,
  pendingTotal: 0,
  rejected: 0,
  lastPushAt: null,
  lastPullAt: null,
  metaLoaded: true,
  paused: null,
};

const noop = () => () => {};

export interface SyncStatusView {
  status: SyncSnapshot["status"];
  /** Pending lesson results. */
  pendingCount: number;
  pendingTotal: number;
  rejected: number;
  lastPushAt: string | null;
  paused: SyncSnapshot["paused"];
  /** False until the stored queue and bookkeeping were read (PLT-016 skeleton). */
  metaLoaded: boolean;
  /** Push and pull now (PLT-016 "Try now"). Never throws. */
  syncNow: () => Promise<void>;
}

/**
 * Status, pending count and last successful push for PLT-016 (PLT-014 criterion 9). With
 * accounts disabled it reports an idle engine with nothing pending.
 */
export function useSyncStatus(engine: LocalSyncEngine | null = getSyncEngine()): SyncStatusView {
  const snapshot = useSyncExternalStore(
    engine ? engine.subscribeSnapshot : noop,
    () => (engine ? engine.snapshot() : IDLE),
    () => IDLE,
  );
  return {
    status: snapshot.status,
    pendingCount: snapshot.pendingResults,
    pendingTotal: snapshot.pendingTotal,
    rejected: snapshot.rejected,
    lastPushAt: snapshot.lastPushAt,
    paused: snapshot.paused,
    metaLoaded: snapshot.metaLoaded,
    syncNow: async () => {
      await engine?.syncNow();
    },
  };
}

/**
 * True while this account device runs its very first pull (nothing pulled yet), for at most
 * `maxMs` after the caller mounted (PLT-015 UX notes: then Learn shows local data).
 */
export function useFirstPullPending(
  engine: LocalSyncEngine | null = getSyncEngine(),
  maxMs = 10_000,
): boolean {
  const snapshot = useSyncExternalStore(
    engine ? engine.subscribeSnapshot : noop,
    () => (engine ? engine.snapshot() : IDLE),
    () => IDLE,
  );
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), maxMs);
    return () => clearTimeout(timer);
  }, [maxMs]);
  return (
    !timedOut &&
    snapshot.metaLoaded &&
    snapshot.lastPullAt === null &&
    snapshot.status === "syncing"
  );
}
