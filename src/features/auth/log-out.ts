/**
 * Log out on this device (PLT-017, ADR-020 §8):
 * 1. one sync round, at most 10 s;
 * 2. count what is still unsynced (pending or rejected) so the screen can warn;
 * 3. sign out locally (works offline), delete the IndexedDB database and the account's
 *    device keys, tell other tabs, and open onboarding's welcome step with a full load
 *    that replaces the history entry (Back never shows the previous account's data).
 */
import { deleteLocalData, getLocalSession } from "@/lib/offline";
import { getSyncEngine, SYNC_TIMINGS, type LocalSyncEngine } from "@/lib/sync";
import { PENDING_SWITCH_KEY } from "./account-switch";
import { SAVE_PROMPT_KEY } from "./save-progress-prompt";
import { sessionStore } from "./session-store";

export interface Unsynced {
  /** Lesson results not on the server yet. */
  results: number;
  /** Every unsynced record (results, settings, profile, hearts). */
  total: number;
}

export async function countUnsynced(): Promise<Unsynced> {
  const records = await (await getLocalSession()).syncQueue.list();
  return {
    results: records.filter((r) => r.kind === "lesson_result").length,
    total: records.length,
  };
}

/** Steps 1–2. Never throws; offline it returns at once. */
export async function prepareLogOut(
  engine: LocalSyncEngine | null = getSyncEngine(),
  timeoutMs: number = SYNC_TIMINGS.logOutSyncTimeoutMs,
): Promise<Unsynced> {
  if (engine) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      engine.syncNow(),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
      }),
    ]);
    clearTimeout(timer);
  }
  try {
    return await countUnsynced();
  } catch {
    return { results: 0, total: 0 };
  }
}

/** Bumped on every log-out, so a page restored from the back-forward cache reloads. */
export const DEVICE_GENERATION_KEY = "polyglow.deviceGeneration";
export const LOGOUT_CHANNEL = "polyglow-device";

export function readDeviceGeneration(): string {
  try {
    return window.localStorage.getItem(DEVICE_GENERATION_KEY) ?? "0";
  } catch {
    return "0";
  }
}

export interface LogOutDeps {
  signOut: () => Promise<void>;
  deleteData: () => Promise<void>;
  navigate: (path: string) => void;
}

const defaultLogOutDeps: LogOutDeps = {
  signOut: () => sessionStore.getState().signOutLocal(),
  deleteData: () => deleteLocalData(),
  navigate: (path) => window.location.replace(path),
};

/** Step 3. */
export async function logOut(deps: LogOutDeps = defaultLogOutDeps): Promise<void> {
  await deps.signOut();
  await deps.deleteData();
  try {
    window.localStorage.removeItem(PENDING_SWITCH_KEY);
    window.localStorage.removeItem(SAVE_PROMPT_KEY);
    window.localStorage.setItem(DEVICE_GENERATION_KEY, String(Date.now()));
  } catch {
    // Storage unavailable: nothing of the account is kept there either.
  }
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(LOGOUT_CHANNEL);
    channel.postMessage({ type: "logged-out" });
    channel.close();
  }
  deps.navigate("/onboarding");
}
