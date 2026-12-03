import { describe, expect, it, vi } from "vitest";
import { computeUserProgress } from "@/features/gamification";
import { SyncMetaSchema } from "@/contracts";
import { SYNC_META_KEY } from "@/lib/offline";
import { NOW } from "@/lib/offline/__tests__/helpers";
import { toLessonResultRow } from "../mapping";
import { pullOnce, PULL_PAGE_SIZE } from "../pull";
import { accountDevice, fakeTransport, id, result, USER, type FakeServer } from "./fakes";

const SAME_INSTANT = "2026-11-28T10:00:00.123456+00:00";

function serverResult(n: number, createdAt: string, over = {}) {
  return { ...toLessonResultRow(result(n, over)), user_id: USER, created_at: createdAt };
}

function settingsRow(over: Record<string, unknown> = {}) {
  return {
    user_id: USER,
    course_id: "en-de",
    daily_goal_xp: 50,
    sound_effects_enabled: false,
    speaking_exercises_enabled: true,
    start_level: "A2",
    goal_plans: { "en-de": { targetLevel: "B1", targetDate: "2027-06-01" } },
    goal_plan: null,
    updated_at: "2026-11-10T10:00:00.000+00:00",
    server_updated_at: "2026-11-10T10:00:01.654321+00:00",
    created_at: "2026-11-10T10:00:01+00:00",
    ...over,
  };
}

async function meta(local: Awaited<ReturnType<typeof accountDevice>>["local"]) {
  return SyncMetaSchema.parse(
    await local.store.transaction("r", (tx) => tx.get("meta", SYNC_META_KEY)),
  );
}

describe("pull (PLT-015 criteria 1–3)", () => {
  it("pages past 1,000 rows with the same created_at (1,200 results)", async () => {
    const { local } = await accountDevice();
    const server: FakeServer = {
      results: Array.from({ length: 1200 }, (_, i) => serverResult(i + 1, SAME_INSTANT)),
      one: {},
    };
    const transport = fakeTransport(undefined, server);
    expect(await pullOnce({ local, userId: USER, transport })).toBe("changed");
    expect(transport.pullLessonResults).toHaveBeenCalledTimes(2);
    expect(await local.account.listAllLessonResults()).toHaveLength(1200);
    const cursors = (await meta(local)).pullCursors!;
    expect(cursors.lessonResults).toEqual({
      createdAt: "2026-11-28T10:00:00.123456Z",
      id: [...server.results]
        .map((r) => r.id as string)
        .sort()
        .at(-1),
    });
    // Next pull starts after the cursor: nothing new, one call.
    vi.mocked(transport.pullLessonResults).mockClear();
    expect(await pullOnce({ local, userId: USER, transport })).toBe("ok");
    expect(transport.pullLessonResults).toHaveBeenCalledTimes(1);
    expect(PULL_PAGE_SIZE).toBe(1000);
  });

  it("results are a union by id: a local result is never updated or deleted", async () => {
    const { local } = await accountDevice();
    await local.progress.saveLessonResult(result(1, { xpEarned: 10 }));
    const server: FakeServer = {
      results: [
        serverResult(1, SAME_INSTANT, {
          xp: { base: 10, perfectBonus: 5 },
          xpEarned: 15,
          perfect: true,
          mistakeCount: 0,
          heartsLost: 0,
        }),
        serverResult(2, SAME_INSTANT),
      ],
      one: {},
    };
    await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) });
    const all = await local.account.listAllLessonResults();
    expect(all.map((r) => r.id).sort()).toEqual([id(1), id(2)]);
    expect(all.find((r) => r.id === id(1))!.xpEarned).toBe(10);
  });

  it("settings LWW: a newer remote record replaces the local one (normalized)", async () => {
    const { local } = await accountDevice();
    const server: FakeServer = {
      results: [],
      one: {
        settings: settingsRow({
          updated_at: "2027-01-01T00:00:00+00:00",
          goal_plans: null,
          goal_plan: { targetLevel: "A2", targetDate: "2027-09-01" },
        }),
      },
    };
    await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) });
    expect(await local.profile.findSettings()).toEqual({
      courseId: "en-de",
      dailyGoalXp: 50,
      soundEffectsEnabled: false,
      speakingExercisesEnabled: true,
      startLevel: "A2",
      goalPlans: { "en-de": { targetLevel: "A2", targetDate: "2027-09-01" } },
      updatedAt: "2027-01-01T00:00:00.000Z",
    });
    expect((await meta(local)).pullCursors!.settings).toBe("2026-11-10T10:00:01.654321Z");
  });

  it("a newer local record that is still pending is kept (and pushed later)", async () => {
    const clock = { now: new Date("2027-02-01T00:00:00.000Z") };
    const { local } = await accountDevice(clock);
    await local.profile.updateSettings({ dailyGoalXp: 10 });
    const server: FakeServer = {
      results: [],
      one: { settings: settingsRow({ updated_at: "2027-01-01T00:00:00+00:00" }) },
    };
    expect(
      await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) }),
    ).toBe("ok");
    expect((await local.profile.findSettings())!.dailyGoalXp).toBe(10);
    expect((await local.syncQueue.list()).map((r) => r.kind)).toEqual(["settings"]);
  });

  it("an older local pending record loses to the remote one and is dropped; a tie takes remote", async () => {
    const { local } = await accountDevice({ now: NOW });
    await local.profile.updateSettings({ dailyGoalXp: 10 });
    const tie = NOW.toISOString().replace("Z", "+00:00");
    const server: FakeServer = {
      results: [],
      one: { settings: settingsRow({ updated_at: tie, daily_goal_xp: 30 }) },
    };
    await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) });
    expect((await local.profile.findSettings())!.dailyGoalXp).toBe(30);
    expect(await local.syncQueue.list()).toEqual([]);
  });

  it("profile and hearts are merged; joinedAt keeps the earliest", async () => {
    const { local } = await accountDevice();
    const before = await local.profile.getProfile();
    const server: FakeServer = {
      results: [],
      one: {
        profiles: {
          user_id: USER,
          display_name: "Mia",
          avatar_kind: "initials",
          avatar_preset_id: null,
          joined_at: "2030-01-01T00:00:00+00:00",
          onboarded_at: "2026-11-01T00:00:00+00:00",
          updated_at: "2030-01-01T00:00:00+00:00",
          server_updated_at: "2030-01-01T00:00:00.5+00:00",
        },
        hearts_state: {
          user_id: USER,
          current: 2,
          refill_started_at: "2030-01-01T00:00:00+00:00",
          updated_at: "2030-01-01T00:00:00+00:00",
          server_updated_at: "2030-01-01T00:00:00.5+00:00",
        },
      },
    };
    await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) });
    expect(await local.profile.getProfile()).toMatchObject({
      id: USER,
      displayName: "Mia",
      joinedAt: before.joinedAt,
    });
    expect((await local.progress.getHearts()).current).toBe(2);
  });

  it("an invalid row is skipped and reported; the rest continues", async () => {
    const { local } = await accountDevice();
    const report = vi.fn();
    const server: FakeServer = {
      results: [{ ...serverResult(1, SAME_INSTANT), accuracy: 7 }, serverResult(2, SAME_INSTANT)],
      one: { settings: settingsRow({ daily_goal_xp: 33 }) },
    };
    const out = await pullOnce(
      { local, userId: USER, transport: fakeTransport(undefined, server) },
      { report },
    );
    expect(out).toBe("changed");
    expect((await local.account.listAllLessonResults()).map((r) => r.id)).toEqual([id(2)]);
    expect(report).toHaveBeenCalledWith("lesson_results", id(1), expect.any(Number));
    expect(report).toHaveBeenCalledWith("settings", USER, expect.any(Number));
    expect((await local.profile.findSettings())!.dailyGoalXp).toBe(20);
  });

  it("a failed or offline pull leaves the cursors as they were", async () => {
    const { local } = await accountDevice();
    const server: FakeServer = {
      results: [serverResult(1, SAME_INSTANT)],
      one: {},
      failPull: () => ({ ok: false, kind: "network", status: 0, code: null }),
    };
    expect(
      await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) }),
    ).toBe("failed");
    const raw = await local.store.transaction("r", (tx) => tx.get("meta", SYNC_META_KEY));
    expect(raw === undefined || SyncMetaSchema.parse(raw).pullCursors === undefined).toBe(true);
    expect(await local.account.listAllLessonResults()).toEqual([]);

    server.failPull = (what) =>
      what === "settings" ? { ok: false, kind: "unauthorized", status: 401, code: null } : null;
    expect(
      await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) }),
    ).toBe("unauthorized");
    const cursors = (await meta(local)).pullCursors!;
    expect(cursors.lessonResults).not.toBeNull();
    expect(cursors.settings).toBeNull();
  });
});

describe("streak across devices (criterion 7)", () => {
  it("a day played only on the other device counts for the streak here", async () => {
    const { local } = await accountDevice();
    await local.progress.saveLessonResult(
      result(1, {
        localDate: "2026-11-27",
        completedAt: "2026-11-27T10:04:30.000Z",
        startedAt: "2026-11-27T10:00:00.000Z",
      }),
    );
    const server: FakeServer = {
      results: [
        serverResult(2, SAME_INSTANT, {
          localDate: "2026-11-28",
          startedAt: "2026-11-28T09:00:00.000Z",
          completedAt: "2026-11-28T09:04:30.000Z",
        }),
      ],
      one: {},
    };
    await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) });
    const results = await local.progress.listLessonResults("en-de");
    const progress = computeUserProgress({
      courseId: "en-de",
      results,
      hearts: await local.progress.getHearts(),
      goalXp: 20,
      today: "2026-11-28",
      now: new Date("2026-11-28T12:00:00.000Z"),
    });
    expect(progress.streak.current).toBe(2);
    expect(progress.totalXp).toBe(20);
  });
});

describe("a fresh device adopting the account (criterion 5)", () => {
  it("takes the account's profile even though its own empty one is newer", async () => {
    const { local } = await accountDevice({ now: new Date("2030-06-01T00:00:00.000Z") });
    const server: FakeServer = {
      results: [],
      one: {
        profiles: {
          user_id: USER,
          display_name: "Mia",
          avatar_kind: "initials",
          avatar_preset_id: null,
          joined_at: "2026-11-01T00:00:00+00:00",
          onboarded_at: "2026-11-01T00:00:00+00:00",
          updated_at: "2026-11-02T00:00:00+00:00",
          server_updated_at: "2026-11-02T00:00:01+00:00",
        },
      },
    };
    await local.account.switchToAccount(USER, { mode: "reset" });
    await pullOnce({ local, userId: USER, transport: fakeTransport(undefined, server) });
    expect(await local.profile.getProfile()).toMatchObject({
      displayName: "Mia",
      onboardedAt: "2026-11-01T00:00:00.000Z",
    });
  });
});
