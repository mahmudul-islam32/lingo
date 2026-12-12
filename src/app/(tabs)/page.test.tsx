import { screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { ToastProvider } from "@/components/ui";
import { renderWithQueryClient } from "@/lib/query/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Settings, UserProgress } from "@/contracts";
import { guestProfileStore } from "@/features/profile";
import { installPromptStore } from "../_pwa/install-prompt-store";
import { FLASH_TOAST_KEY } from "../_shell/flash-toast";
import { DEFAULT_COURSE_ID } from "@/lib/content/constants";
import LearnPage, { metadata } from "./page";
import ProfilePage, { metadata as profileMetadata } from "./profile/page";

/** The feature blocks are mocked: this tests Learn's composition only (PLT-009 AC 1, 2). */
const mocks = vi.hoisted(() => ({
  settings: null as Settings | null,
  progress: {
    status: "success" as "loading" | "error" | "success",
    progress: null as Pick<UserProgress, "completedLessonIds"> | null,
  },
  calls: [] as { name: string; props: Record<string, unknown> }[],
}));

vi.mock("@/features/gamification", () => {
  const block = (name: string) => {
    function Block(props: Record<string, unknown>): ReactElement {
      mocks.calls.push({ name, props });
      return (
        <div data-testid={name} className={props.className as string | undefined}>
          {name}:{String(props.courseId)}
        </div>
      );
    }
    return Block;
  };
  return {
    // DES-004-FU: the bar renders its `today` slot (the Today popover's content) inline here.
    GamificationTopBar: (props: Record<string, unknown>) => {
      mocks.calls.push({ name: "top-bar", props });
      return (
        <div data-testid="top-bar" className={props.className as string | undefined}>
          top-bar:{String(props.courseId)}
          <div data-testid="top-bar-today">{props.today as ReactElement}</div>
        </div>
      );
    },
    StreakLumi: block("streak-lumi"),
    DailyGoalRing: block("daily-goal-ring"),
    // PLT-027: GAM-013's goal-date card and hook (no plan → `null`).
    GoalPlanCard: (props: Record<string, unknown>) => {
      mocks.calls.push({ name: "goal-plan-card", props });
      return <div data-testid="goal-plan-card">goal-plan-card:{String(props.status)}</div>;
    },
    useGoalPlan: () => null,
    useUserProgress: () => mocks.progress,
    // Profile (PLT-026) reads the raw results for its weekly chart; loading here.
    useProgressInputs: () => ({
      status: "loading",
      results: null,
      hearts: null,
      goalXp: 20,
      today: "2026-11-19",
      now: new Date(),
    }),
    settingsQuery: () => ({
      queryKey: ["settings"],
      queryFn: async () => mocks.settings,
    }),
  };
});

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

vi.mock("@/features/path", () => ({
  SkillPath: (props: Record<string, unknown>) => {
    mocks.calls.push({ name: "skill-path", props });
    return <div data-testid="skill-path">skill-path:{String(props.courseId)}</div>;
  },
}));

beforeEach(() => {
  mocks.settings = null;
  mocks.progress = { status: "success", progress: { completedLessonIds: [] } };
  mocks.calls = [];
  window.sessionStorage.clear();
});

const renderLearn = () =>
  renderWithQueryClient(
    <ToastProvider>
      <LearnPage />
    </ToastProvider>,
  );

const cardProps = () => mocks.calls.filter((c) => c.name === "goal-plan-card").at(-1)!.props;

function expectBefore(a: Element, b: Element) {
  expect(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
}

describe("LearnPage (PLT-009, layout DES-004-FU FU-1)", () => {
  it("shows the full-bleed sticky top bar, then the skill path, with one h1", async () => {
    renderLearn();
    expect(metadata.title).toBe("Learn");

    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Learn");
    expect(h1s[0]).toHaveClass("sr-only");

    const learn = screen.getByTestId("learn");
    expect(learn).toHaveClass("flex", "flex-col", "gap-2");
    const bar = screen.getByTestId("top-bar");
    expectBefore(h1s[0]!, bar);
    expectBefore(bar, screen.getByTestId("skill-path"));
    // Sticky, full-bleed and flush with the top (cancels main's px-4 pt-6).
    expect(bar).toHaveClass("sticky", "top-0", "z-10", "-mx-4", "-mt-6");
    // DES-009: static, flush with main's (zero) top padding at 200 % zoom.
    expect(bar).toHaveClass("max-[239px]:static", "max-[239px]:mt-0");
    const path = mocks.calls.filter((c) => c.name === "skill-path").at(-1)!;
    expect(path.props.className).toBe("px-0 pt-0");
    // PD-098: streak message and ring live in the Today popover, not on the page.
    expect(screen.queryByTestId("learn-header")).not.toBeInTheDocument();
    expect(screen.queryByTestId("streak-lumi")).not.toBeInTheDocument();
    expect(screen.queryByTestId("daily-goal-ring")).not.toBeInTheDocument();
    expect(screen.queryByTestId("course-caption")).not.toBeInTheDocument();
  });

  it("passes the goal-plan card into the top bar's Today slot (PLT-027 AC 10 per PD-098)", async () => {
    renderLearn();
    expect(screen.getByTestId("top-bar-today")).toContainElement(
      screen.getByTestId("goal-plan-card"),
    );
    // FIX-014: `undefined` (nothing) until the course is known, then the hook's status
    // (en-de has levels).
    expect(cardProps().status).toBeUndefined();
    await waitFor(() => expect(cardProps().status).toBeNull());
    expect(typeof cardProps().onUseSuggestedGoal).toBe("function");
  });

  it("uses the default course before settings are read; SkillPath gets a course loader", () => {
    renderLearn();
    expect(screen.getByTestId("skill-path")).toHaveTextContent(`skill-path:${DEFAULT_COURSE_ID}`);
    const path = mocks.calls.find((c) => c.name === "skill-path")!;
    expect(typeof path.props.loadCourse).toBe("function");
  });

  it("follows Settings.courseId once settings are read (a Spanish guest keeps en-es)", async () => {
    mocks.settings = {
      courseId: "en-es",
      dailyGoalXp: 20,
      soundEffectsEnabled: true,
      speakingExercisesEnabled: true,
    } as Settings;
    renderLearn();
    await waitFor(() =>
      expect(screen.getByTestId("skill-path")).toHaveTextContent("skill-path:en-es"),
    );
    expect(screen.getByTestId("top-bar")).toHaveTextContent("top-bar:en-es");
    // FIX-014: Spanish has no levels, so the Today slot gets no goal-plan status.
    await waitFor(() =>
      expect(mocks.calls.filter((c) => c.name === "top-bar").at(-1)!.props.courseId).toBe("en-es"),
    );
    expect(cardProps().status).toBeUndefined();
  });

  it("PLT-024 AC 7: an unknown Settings.courseId (course removed) falls back to en-de", async () => {
    mocks.settings = {
      courseId: "xx-removed",
      dailyGoalXp: 20,
      soundEffectsEnabled: true,
      speakingExercisesEnabled: true,
    } as Settings;
    renderLearn();
    await waitFor(() => expect(cardProps().status).toBeNull());
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByTestId("skill-path")).toHaveTextContent(`skill-path:${DEFAULT_COURSE_ID}`);
    expect(screen.getByTestId("top-bar")).toHaveTextContent(`top-bar:${DEFAULT_COURSE_ID}`);
    expect(mocks.calls.some((c) => c.props.courseId === "xx-removed")).toBe(false);
  });

  it("has no temporary lesson list and no page-level spinner (AC 2, AC 11)", () => {
    renderLearn();
    expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId("player-skeleton")).not.toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});

describe("LearnPage install card (PLT-005, kept by PLT-009)", () => {
  it("sits under the top bar and above the path when the app can be installed (FU-1)", () => {
    guestProfileStore.setState({ onboardingComplete: true });
    installPromptStore.setState({
      ready: true,
      isIos: true,
      isStandalone: false,
      dismissedAt: null,
      init: () => {},
    });
    renderLearn();
    const card = screen.getByTestId("install-card");
    expectBefore(screen.getByTestId("top-bar"), card);
    expectBefore(card, screen.getByTestId("skill-path"));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});

describe("LearnPage flash toast (PLT-009 AC 4)", () => {
  it("shows the toast queued by a locked lesson's redirect, once", async () => {
    window.sessionStorage.setItem(FLASH_TOAST_KEY, "Finish the earlier lessons first.");
    renderLearn();
    expect(await screen.findByText("Finish the earlier lessons first.")).toBeInTheDocument();
    expect(window.sessionStorage.getItem(FLASH_TOAST_KEY)).toBeNull();
  });
});

describe("ProfilePage", () => {
  it("renders one h1 and the v2 profile sections (PLT-026)", () => {
    mocks.progress = { status: "loading", progress: null };
    renderWithQueryClient(<ProfilePage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Profile" })).toBeInTheDocument();
    expect(screen.getByTestId("profile-header")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "XP this week" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Settings" })).toBeInTheDocument();
    expect(profileMetadata.title).toBe("Profile");
  });
});
