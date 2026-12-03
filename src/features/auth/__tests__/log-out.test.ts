import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteLocalData, openLocalSession, resetLocalSession } from "@/lib/offline";
import type { LocalSyncEngine } from "@/lib/sync";
import { DEVICE_GENERATION_KEY, logOut, prepareLogOut } from "../log-out";
import { PENDING_SWITCH_KEY } from "../account-switch";
import { SAVE_PROMPT_KEY } from "../save-progress-prompt";

afterEach(() => {
  resetLocalSession();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("log out (PLT-017, ADR-020 §8)", () => {
  it("prepareLogOut syncs at most the timeout, then counts what is unsynced", async () => {
    vi.useFakeTimers();
    const engine = { syncNow: vi.fn(() => new Promise(() => {})) } as unknown as LocalSyncEngine;
    const pending = prepareLogOut(engine, 10_000);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await pending).toEqual({ results: 0, total: 0 });
    expect(engine.syncNow).toHaveBeenCalledTimes(1);
  });

  it("logOut signs out, deletes the data, clears the device keys, then opens onboarding", async () => {
    const order: string[] = [];
    window.localStorage.setItem(PENDING_SWITCH_KEY, "{}");
    window.localStorage.setItem(SAVE_PROMPT_KEY, "{}");
    await logOut({
      signOut: async () => void order.push("sign-out"),
      deleteData: async () => void order.push("delete"),
      navigate: (path) => order.push(`go ${path}`),
    });
    expect(order).toEqual(["sign-out", "delete", "go /onboarding"]);
    expect(window.localStorage.getItem(PENDING_SWITCH_KEY)).toBeNull();
    expect(window.localStorage.getItem(SAVE_PROMPT_KEY)).toBeNull();
    expect(window.localStorage.getItem(DEVICE_GENERATION_KEY)).not.toBeNull();
  });

  it("deleteLocalData removes everything; the next session is a fresh guest", async () => {
    const factory = new IDBFactory();
    const before = await openLocalSession({ indexedDB: factory, IDBKeyRange });
    await before.profile.updateSettings({ courseId: "en-de", dailyGoalXp: 20 });
    const { identity } = await before.profile.bootstrap();
    expect(before.storage.kind).toBe("indexeddb");
    before.close();
    await deleteLocalData({ indexedDB: factory });
    const after = await openLocalSession({ indexedDB: factory, IDBKeyRange });
    const fresh = await after.profile.bootstrap();
    expect(fresh.settings).toBeNull();
    expect(fresh.identity).not.toEqual(identity);
    expect(fresh.profile.onboardedAt).toBeNull();
  });
});
