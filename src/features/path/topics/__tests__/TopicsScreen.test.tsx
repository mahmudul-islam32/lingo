import { screen, waitFor, within } from "@testing-library/react";
import axe from "axe-core";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Settings } from "@/contracts";
import { createFullHearts } from "@/features/gamification";
import { TopicsScreen } from "@/features/path";
import {
  GERMAN_FIXTURE_TOPICS,
  createGermanTopicsFixtureRepository,
} from "@/lib/content/__fixtures__/german-topics-fixture";
import { ContentRepositoryProvider, type BundledContentRepository } from "@/lib/content";
import { createTestQueryClient, renderWithQueryClient } from "@/lib/query/testing";
import { makeOutcomeResult, makeResult } from "../../../gamification/rules/__tests__/fixtures";
import { createStubSession, pending } from "../../../gamification/hooks/__tests__/session-stub";

const mocks = vi.hoisted(() => ({ session: null as unknown }));
vi.mock("@/lib/offline", () => ({ getLocalSession: async () => mocks.session }));

const NOW = new Date("2026-11-30T12:00:00.000Z");
let session: ReturnType<typeof createStubSession>;
let followed: string[] = [];

function recordNavigation(event: MouseEvent) {
  const anchor = (event.target as Element | null)?.closest?.("a");
  if (!anchor) return;
  event.preventDefault();
  followed.push(anchor.getAttribute("href") ?? "");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  followed = [];
  document.addEventListener("click", recordNavigation);
  session = createStubSession();
  mocks.session = session;
  session.progress.listLessonResults.mockResolvedValue([]);
  session.progress.getHearts.mockResolvedValue(createFullHearts(NOW));
  session.profile.findSettings.mockResolvedValue({ courseId: "en-de" } as Settings);
});

afterEach(() => {
  vi.useRealTimers();
  document.removeEventListener("click", recordNavigation);
  vi.restoreAllMocks();
});

const PLAYED = {
  courseId: "en-de",
  localDate: "2026-11-29",
  completedAt: "2026-11-29T10:00:00.000Z",
  startedAt: "2026-11-29T09:58:00.000Z",
};

function done(lessonId: string, unitId: string) {
  return makeResult({ ...PLAYED, unitId, lessonId });
}

/** A review result whose exercises come from `lessonId` (ADR-019: never completes it). */
function reviewed(lessonId: string) {
  return makeOutcomeResult({
    courseId: "en-de",
    lessonId,
    date: "2026-11-29",
    kind: "review",
    outcomes: [["de-a1-u02-l1-ex01", "correct"]],
  });
}

function setup(repository: BundledContentRepository = createGermanTopicsFixtureRepository()) {
  const user = userEvent.setup();
  const client = createTestQueryClient();
  const view = renderWithQueryClient(
    <ContentRepositoryProvider repository={repository}>
      <TopicsScreen timeZone="UTC" />
    </ContentRepositoryProvider>,
    { client },
  );
  return { ...view, user, client };
}

/** Accessible name from visible parts joined by sr-only commas (browsers vary the spaces). */
function nameOf(...parts: string[]): RegExp {
  const escape = (part: string) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${parts.map(escape).join("\\s*,\\s*")}$`);
}

const topicButton = (name: RegExp) => screen.findByRole("button", { name });

describe("TopicsScreen (GAM-016)", () => {
  it("AC3: heading, Back to /practice, intro line and one row per topic in data order", async () => {
    setup();
    expect(screen.getByRole("heading", { level: 1, name: "Life in Germany" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back" })).toHaveAttribute("href", "/practice");
    expect(
      screen.getByText(
        "Lessons for everyday situations. Locked lessons open as you move along your path.",
      ),
    ).toBeInTheDocument();
    await topicButton(/^Meeting people/);
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Meeting peopleSay hello, ask how someone is and be polite.0 of 3 done",
      "Food and shoppingBuy bread, ask for prices and find things in a shop.0 of 3 done",
    ]);
    expect(GERMAN_FIXTURE_TOPICS.topics.map((t) => t.title)).toEqual([
      "Meeting people",
      "Food and shopping",
    ]);
  });

  it("AC4: disclosures start collapsed, toggle with Enter and Space, several open at once", async () => {
    const { user } = setup();
    const meeting = await topicButton(/^Meeting people/);
    const food = screen.getByRole("button", { name: /^Food and shopping/ });
    for (const button of [meeting, food]) {
      expect(button).toHaveAttribute("aria-expanded", "false");
      const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
      expect(panel).not.toBeVisible();
    }
    expect(screen.queryAllByRole("listitem", { hidden: false })).toHaveLength(2);

    meeting.focus();
    await user.keyboard("{Enter}");
    expect(meeting).toHaveAttribute("aria-expanded", "true");
    const meetingPanel = document.getElementById(meeting.getAttribute("aria-controls")!)!;
    expect(meetingPanel).toBeVisible();

    food.focus();
    await user.keyboard(" ");
    expect(food).toHaveAttribute("aria-expanded", "true");
    expect(meeting).toHaveAttribute("aria-expanded", "true");

    await user.click(meeting);
    expect(meeting).toHaveAttribute("aria-expanded", "false");
    expect(meetingPanel).not.toBeVisible();
  });

  it("AC5, AC7, AC8: playable rows link to /lesson/<id>; locked rows are plain text", async () => {
    const { user } = setup();
    await user.click(await topicButton(/^Meeting people/));
    await user.click(screen.getByRole("button", { name: /^Food and shopping/ }));

    const upNext = screen.getByRole("link", { name: nameOf("Hallo!", "A1 · Unit 1", "Up next") });
    expect(upNext).toHaveAttribute("href", "/lesson/de-a1-u01-l1-hallo");
    expect(upNext).toHaveTextContent("Up next");
    expect(upNext).toHaveTextContent("A1 · Unit 1");
    expect(upNext.querySelector("[data-icon='up-next']")).not.toBeNull();

    const locked = document.querySelector<HTMLElement>(
      "[data-lesson='de-a2-u01-l1-im-supermarkt']",
    )!;
    expect(within(locked).queryByRole("link")).toBeNull();
    expect(within(locked).queryByRole("button")).toBeNull();
    expect(locked.querySelector("[tabindex]")).toBeNull();
    // Read by screen readers as one phrase from its visible text (sr-only commas).
    expect(locked).toHaveTextContent(nameOf("At the Supermarket", "A2 · Unit 1", "Locked"));
    expect(locked.querySelector("[data-icon='locked']")).not.toBeNull();
    // Visible label next to the icon: never colour alone (AC18).
    expect(locked).toHaveTextContent("Locked");

    // Only one playable lesson with nothing done.
    expect(screen.getAllByRole("link", { name: /,\s*(Up next|Open|Done)$/ })).toHaveLength(1);
    await user.click(upNext);
    expect(followed).toEqual(["/lesson/de-a1-u01-l1-hallo"]);
  });

  it("AC5, AC6, AC9: Done / Up next / Open / Locked follow the path with start level A2", async () => {
    session.profile.findSettings.mockResolvedValue({
      courseId: "en-de",
      startLevel: "A2",
    } as Settings);
    session.progress.listLessonResults.mockResolvedValue([
      done("de-a1-u01-l2-wie-geht-s", "de-a1-u01"),
      // A review result never completes a lesson (ADR-019).
      reviewed("de-a1-u02-l1-brot"),
    ]);
    const { user } = setup();
    await user.click(await topicButton(/^Meeting people.*1 of 3 done$/));
    await user.click(screen.getByRole("button", { name: /^Food and shopping.*0 of 3 done$/ }));

    const states = [...document.querySelectorAll<HTMLElement>("[data-lesson]")].map((row) => [
      row.dataset.lesson,
      row.dataset.state,
    ]);
    expect(states).toEqual([
      ["de-a1-u01-l1-hallo", "open"],
      ["de-a1-u01-l2-wie-geht-s", "done"],
      ["de-a1-u02-l2-bitte", "open"],
      ["de-a1-u02-l1-brot", "open"],
      ["de-a2-u01-l1-im-supermarkt", "up_next"],
      ["de-a2-u01-l2-was-kostet-das", "locked"],
    ]);
    expect(
      screen.getByRole("link", { name: nameOf("How Are You?", "A1 · Unit 1", "Done") }),
    ).toHaveAttribute("href", "/lesson/de-a1-u01-l2-wie-geht-s");
    expect(
      screen.getByRole("link", { name: nameOf("Bread", "A1 · Unit 2", "Open") }),
    ).toHaveTextContent("Open");
    expect(
      screen.getByRole("link", { name: nameOf("At the Supermarket", "A2 · Unit 1", "Up next") }),
    ).toBeInTheDocument();
  });

  it("DES-005 5.07: PageHeader with a 44 px back link; 4 px bars + 'n of m done'; chevron rotates", async () => {
    const { user } = setup();
    const heading = await screen.findByRole("heading", { level: 1, name: "Life in Germany" });
    const back = screen.getAllByRole("link", { name: "Back" })[0]!;
    expect(heading.closest("header")).toContainElement(back);
    expect(back).toHaveClass("size-11");
    const meeting = await topicButton(/^Meeting people/);
    const bar = within(meeting).getByTestId("topic-progress");
    expect(bar).toHaveClass("h-1", "bg-track");
    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(within(meeting).getByText(/^\d+ of \d+ done$/)).toHaveClass("text-caption");
    const chevron = meeting.querySelector("svg:last-of-type")!;
    expect(chevron.getAttribute("class")).toMatch(/motion-safe:duration-\(--duration-fast\)/);
    expect(chevron.getAttribute("class")).not.toMatch(/rotate-180/);
    await user.click(meeting);
    expect(meeting.querySelector("svg:last-of-type")!.getAttribute("class")).toMatch(/rotate-180/);
  });

  it("DES-009 9.19: at 200 % zoom topic titles and descriptions are not cut; titles hyphenate", async () => {
    setup();
    const meeting = await topicButton(/^Meeting people/);
    const title = within(meeting).getByText("Meeting people");
    const description = within(meeting).getByText(/^Say hello/);
    expect(title).toHaveClass("line-clamp-2", "max-[239px]:line-clamp-none", "hyphens-auto");
    expect(description).toHaveClass("line-clamp-2", "max-[239px]:line-clamp-none");
  });

  it("DES-009 9.19: an expanded topic shows its whole description", async () => {
    const { user } = setup();
    const meeting = await topicButton(/^Meeting people/);
    const description = within(meeting).getByTestId("topic-description");
    expect(description).toHaveClass("line-clamp-2");
    expect(description).not.toHaveClass("line-clamp-none");
    await user.click(meeting);
    expect(meeting).toHaveAttribute("aria-expanded", "true");
    expect(within(meeting).getByTestId("topic-description")).toHaveClass("line-clamp-none");
    await user.click(meeting);
    expect(within(meeting).getByTestId("topic-description")).toHaveClass("line-clamp-2");
  });

  it("AC18: Tab reaches Back, each topic button and each playable lesson link in order", async () => {
    session.progress.listLessonResults.mockResolvedValue([done("de-a1-u01-l1-hallo", "de-a1-u01")]);
    const { user } = setup();
    const meeting = await topicButton(/^Meeting people/);
    await user.click(meeting);
    await user.click(screen.getByRole("button", { name: /^Food and shopping/ }));
    (document.activeElement as HTMLElement | null)?.blur();

    const order: string[] = [];
    for (let i = 0; i < 5; i++) {
      await user.tab();
      const el = document.activeElement as HTMLElement;
      // The back link is an icon with a name (DES-005 PageHeader); rows read their text.
      order.push(el.getAttribute("aria-label") || (el.textContent ?? "").replace(/\s*,\s*/g, ", "));
    }
    expect(order).toEqual([
      "Back",
      "Meeting peopleSay hello, ask how someone is and be polite.1 of 3 done",
      "Hallo!, A1 · Unit 1, Done",
      "How Are You?, A1 · Unit 1, Up next",
      "Food and shoppingBuy bread, ask for prices and find things in a shop.0 of 3 done",
    ]);
    // Locked rows are skipped: the next Tab leaves the screen.
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("AC11: finishing a lesson updates the states and counts without a reload", async () => {
    const { user, client } = setup();
    await user.click(await topicButton(/^Meeting people.*0 of 3 done$/));
    session.progress.listLessonResults.mockResolvedValue([done("de-a1-u01-l1-hallo", "de-a1-u01")]);
    await client.invalidateQueries({ queryKey: ["progress", "en-de"] });
    expect(await topicButton(/^Meeting people.*1 of 3 done$/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: nameOf("How Are You?", "A1 · Unit 1", "Up next") }),
    ).toBeInTheDocument();
  });

  it("AC12: loading shows skeleton rows with a status", () => {
    session.progress.listLessonResults.mockReturnValue(pending());
    setup();
    expect(screen.getByRole("status")).toHaveTextContent("Loading the topics");
    expect(screen.getByTestId("topics-skeleton").children.length).toBeGreaterThan(1);
    expect(screen.getByRole("heading", { level: 1, name: "Life in Germany" })).toBeInTheDocument();
  });

  it("AC13: topics can't be read: Lumi, message, 'Try again' refetches, 'Back' to Practice", async () => {
    const repository = createGermanTopicsFixtureRepository();
    const getTopics = vi
      .spyOn(repository, "getTopics")
      .mockRejectedValueOnce(new Error("chunk failed"));
    const { user } = setup(repository);
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't load the topics.");
    expect(document.querySelector("svg[data-pose]")).not.toBeNull();
    const backs = screen.getAllByRole("link", { name: "Back" });
    expect(backs.map((a) => a.getAttribute("href"))).toEqual(["/practice", "/practice"]);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await topicButton(/^Meeting people/)).toBeInTheDocument();
    expect(getTopics).toHaveBeenCalledTimes(2);
  });

  it("AC13: the course can't be read: the same error state", async () => {
    const repository = createGermanTopicsFixtureRepository();
    vi.spyOn(repository, "getCourse").mockRejectedValue(new Error("bad manifest"));
    setup(repository);
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't load the topics.");
  });

  it("AC14: a course without topics: empty message and 'Back to Practice', nothing logged", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    setup(createGermanTopicsFixtureRepository(null));
    expect(await screen.findByText("There are no topics for this course yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Practice" })).toHaveAttribute(
      "href",
      "/practice",
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("results can't be read: lessons show as on the path (first lesson up next)", async () => {
    session.progress.listLessonResults.mockRejectedValue(new Error("quota"));
    const { user } = setup();
    await user.click(await topicButton(/^Meeting people.*0 of 3 done$/));
    expect(
      screen.getByRole("link", { name: nameOf("Hallo!", "A1 · Unit 1", "Up next") }),
    ).toBeInTheDocument();
  });

  describe("AC18: no serious or critical axe violations (jsdom; contrast is checked in e2e)", () => {
    async function seriousViolations() {
      const results = await axe.run(document.body, {
        rules: {
          "color-contrast": { enabled: false },
          // WCAG 2.5.3: names come from the visible text (no overriding aria-label).
          "label-content-name-mismatch": { enabled: true },
        },
      });
      return results.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    }

    it("collapsed and expanded", async () => {
      const { user } = setup();
      await topicButton(/^Meeting people/);
      expect(await seriousViolations()).toEqual([]);
      await user.click(screen.getByRole("button", { name: /^Meeting people/ }));
      await user.click(screen.getByRole("button", { name: /^Food and shopping/ }));
      expect(await seriousViolations()).toEqual([]);
    });

    it("loading", async () => {
      session.progress.listLessonResults.mockReturnValue(pending());
      setup();
      expect(await seriousViolations()).toEqual([]);
    });

    it("error", async () => {
      const repository = createGermanTopicsFixtureRepository();
      vi.spyOn(repository, "getTopics").mockRejectedValue(new Error("chunk failed"));
      setup(repository);
      await screen.findByRole("alert");
      expect(await seriousViolations()).toEqual([]);
    });

    it("empty", async () => {
      setup(createGermanTopicsFixtureRepository(null));
      await waitFor(() =>
        expect(screen.getByText("There are no topics for this course yet.")).toBeInTheDocument(),
      );
      expect(await seriousViolations()).toEqual([]);
    });
  });
});
