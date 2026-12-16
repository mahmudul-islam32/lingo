import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LessonResult, Settings } from "@/contracts";
import { createFullHearts, loseHearts, type ReviewQueue } from "@/features/gamification";
import { ListGroup } from "@/components/ui";
import {
  PRACTICE_INTRO_TEXT,
  PracticeScreen,
  REVIEW_BANNED_WORDS,
  REVIEW_CAUGHT_UP_TEXT,
  ReviewRow,
  reviewDueText,
} from "@/features/path";
import { ContentRepositoryProvider, type BundledContentRepository } from "@/lib/content";
import { createTestQueryClient, renderWithQueryClient } from "@/lib/query/testing";
import { makeOutcomeResult } from "../../../gamification/rules/__tests__/fixtures";
import { createStubSession, pending } from "../../../gamification/hooks/__tests__/session-stub";
import { twoUnitCourse } from "../../rules/__tests__/fixtures";

const mocks = vi.hoisted(() => ({ session: null as unknown }));
vi.mock("@/lib/offline", () => ({ getLocalSession: async () => mocks.session }));

const COURSE = twoUnitCourse.id;
const LESSON = twoUnitCourse.units[0]!.lessons[0]!.id;
const UNIT = twoUnitCourse.units[0]!.id;
const NOW = new Date("2026-12-10T12:00:00.000Z");

type Queue = Pick<ReviewQueue, "status" | "dueCount" | "eligibleCount">;
const STATES: Record<string, Queue> = {
  loading: { status: "loading", dueCount: 0, eligibleCount: 0 },
  "no history": { status: "success", dueCount: 0, eligibleCount: 0 },
  due: { status: "success", dueCount: 3, eligibleCount: 5 },
  "due (one)": { status: "success", dueCount: 1, eligibleCount: 1 },
  "caught up": { status: "success", dueCount: 0, eligibleCount: 4 },
};

const seriousViolations = async (container: Element) => {
  const results = await axe.run(container, {
    // jsdom has no layout or computed colours; contrast is covered by the token tests.
    rules: { "color-contrast": { enabled: false } },
  });
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
};

let followed: string[] = [];
function recordNavigation(event: MouseEvent) {
  const anchor = (event.target as Element | null)?.closest?.("a");
  if (!anchor) return;
  event.preventDefault();
  followed.push(anchor.getAttribute("href") ?? "");
}
beforeEach(() => {
  followed = [];
  document.addEventListener("click", recordNavigation);
});
afterEach(() => {
  document.removeEventListener("click", recordNavigation);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderRow = (queue: Queue) =>
  render(
    <ListGroup>
      <ReviewRow queue={queue} />
    </ListGroup>,
  );
const reviewLink = () => screen.getByRole("link", { name: /^Review/ });

describe("ReviewRow states (GAM-015 AC10–AC13, DES-005 5.05)", () => {
  it("loading: a row-sized skeleton, busy, no link and no text flash", () => {
    renderRow(STATES.loading!);
    const row = screen.getByTestId("review-row");
    expect(row).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText(REVIEW_CAUGHT_UP_TEXT)).not.toBeInTheDocument();
  });

  it("no history: no row at all", () => {
    renderRow(STATES["no history"]!);
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("due: the whole row links to /review, '3 to review' under the title", () => {
    renderRow(STATES.due!);
    expect(reviewLink()).toHaveAttribute("href", "/review");
    expect(reviewLink()).toHaveAccessibleName("Review 3 to review");
    expect(reviewDueText(1)).toBe("1 to review");
  });

  it("caught up: 'All caught up', still a link to /review (no separate button)", () => {
    renderRow(STATES["caught up"]!);
    expect(reviewLink()).toHaveAccessibleName(`Review ${REVIEW_CAUGHT_UP_TEXT}`);
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("error: nothing is rendered", () => {
    renderRow({ status: "error", dueCount: 0, eligibleCount: 0 });
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("never uses blaming or exam words (AC12)", () => {
    for (const state of ["due", "caught up"]) {
      const { unmount, container } = renderRow(STATES[state]!);
      const text = container.textContent ?? "";
      for (const word of REVIEW_BANNED_WORDS) {
        expect(text).not.toMatch(new RegExp(`\\b${word}\\b`, "i"));
      }
      unmount();
    }
  });

  it("no serious axe violations; keyboard Enter follows the link", async () => {
    const { container } = renderRow(STATES.due!);
    expect(await seriousViolations(container)).toEqual([]);
    const user = userEvent.setup();
    reviewLink().focus();
    await user.keyboard("{Enter}");
    expect(followed).toEqual(["/review"]);
  });
});

describe("Review row on Practice (GAM-015 AC9, AC11, AC15)", () => {
  let session: ReturnType<typeof createStubSession>;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    session = createStubSession();
    mocks.session = session;
    session.progress.getHearts.mockResolvedValue(createFullHearts(NOW));
    session.profile.findSettings.mockResolvedValue({ courseId: COURSE } as Settings);
  });

  const wrong = (date: string): LessonResult =>
    makeOutcomeResult({
      courseId: COURSE,
      lessonId: LESSON,
      date,
      outcomes: [["ex-1", "incorrect"]],
    });

  function setup() {
    const repository = {
      getCourse: vi.fn().mockResolvedValue(twoUnitCourse),
    } as unknown as BundledContentRepository;
    return renderWithQueryClient(
      <ContentRepositoryProvider repository={repository}>
        <PracticeScreen timeZone="UTC" />
      </ContentRepositoryProvider>,
      { client: createTestQueryClient() },
    );
  }

  it("sits under the intro and above the lesson list", async () => {
    session.progress.listLessonResults.mockResolvedValue([
      { ...wrong("2026-12-09"), unitId: UNIT },
    ]);
    setup();
    const review = await screen.findByRole("link", { name: "Review 1 to review" });
    const intro = screen.getByText(PRACTICE_INTRO_TEXT);
    const firstLesson = (await screen.findAllByRole("link", { name: /^Practise / }))[0]!;
    expect(intro.compareDocumentPosition(review) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      review.compareDocumentPosition(firstLesson) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("a new learner (no finished lessons) gets no Review row (DES-005 5.03)", async () => {
    session.progress.listLessonResults.mockResolvedValue([]);
    setup();
    await screen.findByRole("heading", { name: "No lessons to practise yet" });
    expect(screen.queryByRole("link", { name: /^Review/ })).not.toBeInTheDocument();
  });

  it("is offered at 0 hearts and after any number of reviews today (no cap)", async () => {
    let hearts = createFullHearts(NOW);
    for (let i = 0; i < 5; i += 1) hearts = loseHearts(hearts, 1, NOW);
    session.progress.getHearts.mockResolvedValue(hearts);
    const reviews = Array.from({ length: 6 }, (_, i) =>
      makeOutcomeResult({
        courseId: COURSE,
        lessonId: LESSON,
        kind: "review",
        date: "2026-12-10",
        time: `0${i}:00`,
        outcomes: [["ex-1", "incorrect"]],
      }),
    );
    session.progress.listLessonResults.mockResolvedValue([
      { ...wrong("2026-12-09"), unitId: UNIT },
      ...reviews,
    ]);
    setup();
    expect(await screen.findByRole("link", { name: /^Review \d+ to review$/ })).toHaveAttribute(
      "href",
      "/review",
    );
  });

  it("a read error hides the row; the list shows its own error as before", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    session.progress.listLessonResults.mockRejectedValue(new Error("quota"));
    setup();
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Review/ })).not.toBeInTheDocument();
  });

  it("while loading, only one status is announced", () => {
    session.progress.listLessonResults.mockReturnValue(pending());
    setup();
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });
});
