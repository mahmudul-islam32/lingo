"use client";

import { useEffect } from "react";
import { onAccountSwitched, refreshDeviceData, sessionStore } from "@/features/auth";
import { configureSyncEngine, getSyncEngine, startSyncTriggers } from "@/lib/sync";

/** The first pull after a switch waits at most this long (PLT-015 UX notes). */
export const FIRST_PULL_WAIT_MS = 10_000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Starts the sync engine once per tab (PLT-014, PLT-015). A no-op without the accounts
 * flag: no engine, no request. Wires it to the session: a refused session marks it
 * `expired` and a new log-in resumes the engine; after a guest → account switch it syncs
 * at once (push and pull, at most 10 s before the screen moves on). Merged data, here or
 * in another tab, refreshes what the app shows without a reload.
 */
export function SyncBootstrap() {
  useEffect(() => {
    configureSyncEngine({
      onSessionExpired: () => sessionStore.getState().markExpired(),
      onSynced: ({ pulled }) => {
        if (pulled) void refreshDeviceData();
      },
    });
    const engine = getSyncEngine();
    if (!engine) return;
    const stop = startSyncTriggers(engine, {
      onRemoteSynced: () => void refreshDeviceData(),
    });
    let last = sessionStore.getState().status;
    const offSession = sessionStore.subscribe((state) => {
      if (state.status === "signed-in" && last !== "signed-in") {
        engine.resume();
        void engine.syncNow();
      }
      last = state.status;
    });
    const offSwitch = onAccountSwitched(async () => {
      engine.resume();
      await Promise.race([engine.syncNow(), wait(FIRST_PULL_WAIT_MS)]);
    });
    return () => {
      stop();
      offSession();
      offSwitch();
    };
  }, []);
  return null;
}
