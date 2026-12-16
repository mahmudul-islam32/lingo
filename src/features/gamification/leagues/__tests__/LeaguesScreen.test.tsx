import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LessonResult, Settings } from "@/contracts";
import {
  addDays,
  createFullHearts,
  LEAGUES_HERO_TITLE,
  LEAGUES_SUBTITLE,
  LEAGUES_TITLE,
  LeaguesScreen,
  toLocalDate,
} from "@/features/gamification";
import { createTestQueryClient, renderWithQueryClient } from "@/lib/query/testing";
import { makeResult } from "../../rules/__tests__/fixtures";
import { createStubSession, pending, type StubSession } from "../../hooks/__tests__/session-stub";

const mocks = vi.hoisted(() => ({ session: null as unknown }));
vi.mock("@/lib/offline", () => ({ getLocalSession: async () => mocks.session }));

const COURSE = "en-de";
const TZ = "UTC";
let session: StubSession;

beforeEach(() => {
  session = createStubSession();
  mocks.session = session;
  session.progress.listLessonResults.mockResolvedValue([]);
  session.progress.getHearts.mockResolvedValue(createFullHearts(new Date()));
  session.profile.findSettings.mockResolvedValue({ courseId: COURSE } as Settings);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function onDay(localDate: string, perfect = true): LessonResult {
  return makeResult({
    courseId: COURSE,
    localDate,
    timeZone: TZ,
    ...(perfect ? {} : { mistakeCount: 1, perfect: false }),
  });
}

function setup() {
  return renderWithQueryClient(<LeaguesScreen timeZone={TZ} />, {
    client: createTestQueryClient(),
  });
}

/** The weekly XP number, next to its "Your XP this week" label in the StatTile. */
async function weeklyXp() {
  const label = await screen.findByText("Your XP this week");
  return label.nextElementSibling as HTMLElement;
}

describe("LeaguesScreen (GAM-012 AC10, AC11)", () => {
  it("honest state: heading, explanation and the shield illustration", async () => {
    setup();
    // DES-005 5.08: a visible "Leagues" h1 (PageHeader), the hero below as an h2.
    const h1 = screen.getByRole("heading", { level: 1, name: "Leagues" });
    expect(LEAGUES_TITLE).toBe("Leagues");
    expect(h1).toHaveClass("text-title");
    expect(h1).not.toHaveClass("sr-only");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: LEAGUES_HERO_TITLE })).toBeInTheDocument();
    expect(screen.getByText(LEAGUES_SUBTITLE)).toBeInTheDocument();
    expect(screen.getByTestId("league-shield")).toHaveAttribute("aria-hidden", "true");
    // The Lumi message card is gone (it repeated the hero).
    expect(document.querySelector("svg[data-pose]")).toBeNull();
    expect(screen.queryByText(/sign-in and sync launch/)).toBeNull();
    await weeklyXp();
  });

  it("shows the learner's own XP this week as a single card", async () => {
    vi.useFakeTimers({ now: new Date("2026-11-19T12:00:00Z"), toFake: ["Date"] }); // Thursday
    const today = toLocalDate(new Date(), TZ);
    session.progress.listLessonResults.mockResolvedValue([
      onDay(addDays(today, -4)), // last Sunday: not this week
      onDay(addDays(today, -3)), // Monday: 15
      onDay(today, false), // 10
    ]);
    setup();
    // Gold StatTile layout="inline", number only.
    expect(await weeklyXp()).toHaveTextContent(/^25$/);
    expect(screen.getByText("Your XP this week")).toBeInTheDocument();
  });

  it("new learner: 0 XP this week", async () => {
    setup();
    expect(await weeklyXp()).toHaveTextContent(/^0$/);
  });

  it("no list items, names, ranks or controls (AC10, AC11)", async () => {
    session.progress.listLessonResults.mockResolvedValue([onDay(toLocalDate(new Date(), TZ))]);
    setup();
    expect(await weeklyXp()).toHaveTextContent(/^15$/);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryAllByRole("list")).toHaveLength(0);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/rank|bronze|silver|gold|promotion|#\d/i);
  });

  it("loading: a skeleton with a status", () => {
    session.progress.listLessonResults.mockReturnValue(pending());
    setup();
    expect(screen.getByRole("status")).toHaveTextContent("Loading your XP this week");
  });

  it("results can't be read: the XP card is left out, the screen still shows", async () => {
    session.progress.listLessonResults.mockRejectedValue(new Error("quota"));
    setup();
    await vi.waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByText("Your XP this week")).not.toBeInTheDocument();
  });

  it("contains no leaderboard data or colour literals in its code path", () => {
    const dir = join(__dirname, "..");
    for (const file of ["LeaguesScreen.tsx", "LeagueShield.tsx", "copy.ts"]) {
      const src = readFileSync(join(dir, file), "utf8");
      expect(src, file).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
      expect(src, file).not.toMatch(/leaderboard\s*[:=]|rank\s*[:=]|players?\s*[:=]/i);
    }
  });
});
