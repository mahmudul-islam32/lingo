import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Course } from "@/contracts";
import { LEVEL_PICKER_EVENT, createFullHearts } from "@/features/gamification";
import {
  SkillPath,
  SkillPathView,
  computePathNodes,
  pathCopy,
  type SkillPathProps,
  type SkillPathViewProps,
} from "@/features/path";
import { ToastProvider } from "@/components/ui";
import { queryKeys } from "@/lib/query";
import { renderWithQueryClient } from "@/lib/query/testing";
import {
  GERMAN_FIXTURE_COURSE,
  createGermanFixtureRepository,
} from "@/lib/content/__fixtures__/german-fixture-course";
import { makeResult } from "../../../gamification/rules/__tests__/fixtures";
import { createStubSession } from "../../../gamification/hooks/__tests__/session-stub";
import { unitOneCourse } from "../../rules/__tests__/fixtures";
import {
  allLessonIds,
  lessonIdOf,
  lessonIdsOfLevel,
  makeLevelCourse,
} from "../../rules/__tests__/level-fixtures";
import { HEADER_CLEARANCE } from "../scroll-to-center";

const mocks = vi.hoisted(() => ({ session: null as unknown }));
vi.mock("@/lib/offline", () => ({ getLocalSession: async () => mocks.session }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}));

const DE = GERMAN_FIXTURE_COURSE;
const DE_IDS = allLessonIds(DE);
/** A1 (2 units) and A2 (2 units) with content, B1 and B2 "Coming soon". */
const TWO_LEVELS = makeLevelCourse({ A1: 2, A2: 2, B1: 0, B2: 0 });
const A1_IDS = lessonIdsOfLevel(TWO_LEVELS, "A1");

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
  vi.restoreAllMocks();
});

function viewProps(course: Course, completed: readonly string[], active: string | null) {
  return { course, nodes: computePathNodes(course, completed, active) };
}

function setup(
  props: Partial<SkillPathViewProps> & {
    course?: Course;
    completed?: readonly string[];
    active?: string | null;
  } = {},
) {
  const { completed = [], active = null, course = DE, ...rest } = props;
  const onLockedLesson = vi.fn<SkillPathViewProps["onLockedLesson"]>();
  const user = userEvent.setup();
  const view = render(
    <SkillPathView
      {...viewProps(course, completed, active)}
      canStartLesson
      onLockedLesson={onLockedLesson}
      {...rest}
    />,
  );
  const rerenderWith = (done: readonly string[]) =>
    view.rerender(
      <SkillPathView
        {...viewProps(course, done, null)}
        canStartLesson
        onLockedLesson={onLockedLesson}
        {...rest}
      />,
    );
  return { user, onLockedLesson, rerenderWith, ...view };
}

/** Node controls (links and buttons named "… Lesson N: …"), in DOM order. */
function nodeControls(): HTMLElement[] {
  return [
    ...screen.queryAllByRole("link", { name: /Lesson \d+: / }),
    ...screen.queryAllByRole("button", { name: /Lesson \d+: / }),
  ].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}
function node(name: string | RegExp): HTMLElement {
  const matches = [
    ...screen.queryAllByRole("link", { name }),
    ...screen.queryAllByRole("button", { name }),
  ];
  expect(matches, `one node named ${String(name)}`).toHaveLength(1);
  return matches[0]!;
}
const levelButton = (title: RegExp) => screen.getByRole("button", { name: title });
const levelSection = (level: string) =>
  document.querySelector<HTMLElement>(`section[data-level="${level}"]`)!;
/** "true" / "false": whether a level's panel is open (its header may be hidden, DES-004). */
const expandedOf = (level: string) => levelSection(level).getAttribute("data-expanded");
/** DES-004 4.03: what the top-bar level chip does. */
function openPicker() {
  act(() => {
    window.dispatchEvent(
      new CustomEvent(LEVEL_PICKER_EVENT, { detail: { courseId: undefined, trigger: null } }),
    );
  });
  return screen.getByRole("dialog", { name: pathCopy.LEVEL_PICKER_TITLE });
}

describe("level and unit headers (GAM-010 AC3, AC4)", () => {
  it("German fixture: A1 header with progress, A2 'Coming soon', in CEFR order", () => {
    setup({ completed: [DE_IDS[0]!] });
    const h2s = screen.getAllByRole("heading", { level: 2 });
    expect(h2s.map((h) => h.textContent)).toEqual([
      "A1 · Beginner, 1 of 4 lessons completed",
      "A2 · Elementary",
    ]);
    expect(within(levelSection("A2")).getByText(pathCopy.COMING_SOON_TEXT)).toBeInTheDocument();
    // DES-004 4.03: the open current level has no header card, only a screen-reader h2.
    expect(h2s[0]).toHaveClass("sr-only");
    expect(screen.queryByRole("button", { name: /^A1 · Beginner/ })).toBeNull();
  });

  it("unit headers are h3s with 'Unit N', title, description and progress from the data", () => {
    const course = makeLevelCourse({ A1: 2 }, 3);
    setup({ course, completed: [lessonIdOf("A1", 1, 1)] });
    const h3s = screen.getAllByRole("heading", { level: 3 });
    expect(h3s.map((h) => h.textContent)).toEqual(["Unit 1: A1 Unit 1", "Unit 2: A1 Unit 2"]);
    expect(h3s[0]).toHaveAccessibleName("Unit 1: A1 Unit 1");
    const unitOne = h3s[0]!.closest("section")!;
    expect(within(unitOne).getByText("1 of 3 lessons completed")).toBeInTheDocument();
    expect(within(unitOne).getByText("What you learn in A1 unit 1.")).toBeInTheDocument();
    expect(within(levelSection("A1")).getByRole("heading", { level: 2 })).toHaveTextContent(
      "1 of 6 lessons completed",
    );
  });

  it("the current (headerless) level's description is not on the path but in the level sheet (GAM-017)", () => {
    setup();
    expect(screen.queryByText("Everyday phrases and basic needs.")).toBeNull();
    const picker = openPicker();
    const row = within(picker).getByRole("button", { name: /^A1 · Beginner, / });
    // Third line, linked as the row's description; the row's name is unchanged.
    expect(row).toHaveAccessibleDescription("Everyday phrases and basic needs.");
    expect(row).toHaveAccessibleName(/^A1 · Beginner, \d+ of \d+ · current$/);
    // In the row's card (the <li>), outside the button: its visible text stays the name.
    const desc = within(row.closest("li")!).getByText("Everyday phrases and basic needs.");
    expect(desc).toHaveClass("mt-0.5", "line-clamp-2", "text-caption", "text-fg-muted");
    expect(row).not.toContainElement(desc);
  });

  it("a level whose header row is shown keeps its description on the path when expanded", async () => {
    const course = {
      ...TWO_LEVELS,
      levels: TWO_LEVELS.levels!.map((l) =>
        l.level === "A2" ? { ...l, description: "Past tense and plans." } : l,
      ),
    };
    const { user } = setup({ course });
    expect(screen.queryByText("Past tense and plans.")).toBeNull();
    await user.click(levelButton(/^A2 ·/));
    expect(screen.getByText("Past tense and plans.")).toBeInTheDocument();
  });

  it("heading hierarchy: every h3 is inside a level section with an h2", () => {
    setup({ course: TWO_LEVELS, completed: A1_IDS });
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(4);
    for (const h3 of screen.getAllByRole("heading", { level: 3 })) {
      const level = h3.closest("section[data-level]")!;
      expect(level.querySelector("h2")).not.toBeNull();
    }
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
  });

  it("'Coming soon' levels have no button and no nodes; Lumi only on the first", () => {
    setup({ course: TWO_LEVELS });
    for (const level of ["B1", "B2"]) {
      const section = levelSection(level);
      expect(section).toHaveAttribute("data-level-state", "coming_soon");
      expect(within(section).queryByRole("button")).toBeNull();
      expect(within(section).getByText("Coming soon")).toBeInTheDocument();
    }
    expect(levelSection("B1").querySelector("[data-pose='idle']")).not.toBeNull();
    expect(levelSection("B2").querySelector("[data-pose]")).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "B1 · Intermediate" })).toBeVisible();
  });
});

describe("lesson numbering, names and toast (GAM-010 AC5)", () => {
  it("names nodes 'Unit N, Lesson M: title, state', numbered within the unit", () => {
    setup({ completed: DE_IDS.slice(0, 1) });
    expect(nodeControls().map((c) => c.getAttribute("data-state"))).toEqual([
      "completed",
      "available",
      "locked",
      "locked",
    ]);
    node("Unit 1, Lesson 1: Hallo!, completed. Start again");
    node("Unit 1, Lesson 2: How Are You?, up next. Start");
    node("Unit 2, Lesson 1: Bread, locked");
    node("Unit 2, Lesson 2: Please, locked");
  });

  it("the visible title is part of the name (WCAG 2.5.3); no numbering shown (DES-004 4.07)", () => {
    setup();
    const control = node(/^Unit 2, Lesson 1: Bread, locked$/);
    expect(within(control).getByTestId("path-node-title")).toHaveTextContent(/^Bread$/);
    expect(within(control).queryByText("Unit 2 · Lesson 1")).toBeNull();
    expect(control).not.toHaveAttribute("aria-label");
  });

  it("cross-unit unlocking: finishing Unit 1 makes Unit 2, Lesson 1 up next", () => {
    setup({ completed: DE_IDS.slice(0, 2) });
    expect(node(/^Unit 2, Lesson 1: Bread, up next/).tagName).toBe("A");
    expect(node(/^Unit 2, Lesson 1/)).toHaveAttribute("href", `/lesson/${DE_IDS[2]}`);
  });

  it("the locked toast names the available lesson by unit and lesson", async () => {
    const { user, onLockedLesson } = setup({ completed: DE_IDS.slice(0, 2) });
    await user.click(node(/^Unit 2, Lesson 2:/));
    expect(onLockedLesson).toHaveBeenCalledWith(
      "Finish Unit 2, Lesson 1 to unlock this one.",
      DE_IDS[3],
    );
    expect(followed).toEqual([]);
  });

  it("the toast text for a later unit: 'Finish Unit 2, Lesson 4 to unlock this one.'", () => {
    expect(pathCopy.lockedToastText(4, 2)).toBe("Finish Unit 2, Lesson 4 to unlock this one.");
    expect(pathCopy.lockedToastText(4)).toBe("Finish Lesson 4 to unlock this one.");
    expect(pathCopy.nodeAccessibleName(2, "Bread", "locked", 3)).toBe(
      "Unit 3, Lesson 2: Bread, locked",
    );
    expect(pathCopy.lessonNumberText(2, 3)).toBe("Unit 3 · Lesson 2");
    expect(pathCopy.unitNumberText(3)).toBe("Unit 3");
  });

  it("a locked node in a later level names the current level's lesson", async () => {
    const { user, onLockedLesson } = setup({ course: TWO_LEVELS, completed: A1_IDS.slice(0, 3) });
    await user.click(levelButton(/^A2 ·/));
    await user.click(node(/^Unit 1, Lesson 1: A2 U1 L1, locked/));
    expect(onLockedLesson).toHaveBeenCalledWith(
      "Finish Unit 2, Lesson 2 to unlock this one.",
      lessonIdOf("A2", 1, 1),
    );
  });
});

describe("expand and collapse (GAM-010 AC6, AC7)", () => {
  it("on open only the current level is expanded; completed and locked are collapsed", () => {
    const course = makeLevelCourse({ A1: 1, A2: 1, B1: 1 });
    setup({ course, completed: lessonIdsOfLevel(course, "A1") });
    expect(levelButton(/^A1 ·/)).toHaveAttribute("aria-expanded", "false");
    expect(expandedOf("A2")).toBe("true");
    expect(levelButton(/^B1 ·/)).toHaveAttribute("aria-expanded", "false");
    expect(levelSection("A1")).toHaveAttribute("data-level-state", "completed");
    expect(levelSection("B1")).toHaveAttribute("data-level-state", "locked");
    // Collapsed levels: no unit headers and no nodes in the DOM.
    expect(within(levelSection("A1")).queryAllByRole("heading", { level: 3 })).toHaveLength(0);
    expect(within(levelSection("B1")).queryAllByRole("listitem")).toHaveLength(0);
    expect(nodeControls()).toHaveLength(2);
    expect(node(/^Unit 1, Lesson 1: A2 U1 L1, up next/)).toBeInTheDocument();
  });

  it("aria-controls points at the panel, present when collapsed too", async () => {
    const { user } = setup({ course: TWO_LEVELS });
    const button = levelButton(/^A2 ·/);
    const panelId = button.getAttribute("aria-controls")!;
    expect(document.getElementById(panelId)).toBeEmptyDOMElement();
    await user.click(button);
    expect(document.getElementById(panelId)).toContainElement(node(/A2 U1 L1/));
  });

  it("keyboard: Enter expands and Space collapses a focused level header", async () => {
    const { user } = setup({ course: TWO_LEVELS });
    const button = levelButton(/^A2 ·/);
    button.focus();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(nodeControls()).toHaveLength(8);
    expect(button).toHaveFocus();
    await user.keyboard(" ");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(nodeControls()).toHaveLength(4);
  });

  it("the first Tab stop is the first node: no level card above the path (DES-004 4.03)", async () => {
    const { user } = setup();
    await user.tab();
    expect(node(/^Unit 1, Lesson 1: Hallo!/)).toHaveFocus();
  });

  it("level picker (top-bar chip): lists the levels and opens the chosen one (DES-004 4.03)", async () => {
    const { user } = setup({ course: TWO_LEVELS, completed: A1_IDS });
    const picker = openPicker();
    const rows = within(picker).getAllByRole("button", { name: /^[AB][12] · / });
    // The name is the visible text (no aria-label; WCAG 2.5.3, axe label-content-name-mismatch).
    rows.forEach((r) => expect(r).not.toHaveAttribute("aria-label"));
    [
      "A1 · Beginner, 4 of 4 · completed",
      "A2 · Elementary, 0 of 4 · current",
      "B1 · Intermediate, Coming soon",
      "B2 · Upper Intermediate, Coming soon",
    ].forEach((name, i) => expect(rows[i]).toHaveAccessibleName(name));
    expect(rows[1]).toHaveAttribute("aria-current", "true");
    expect(rows[2]).toBeDisabled();
    await user.click(rows[0]!);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(expandedOf("A1")).toBe("true");
    expect(expandedOf("A2")).toBe("false");
    // The current level, now collapsed, gets its header card back.
    expect(levelButton(/^A2 ·/)).toHaveAttribute("aria-expanded", "false");
  });

  it("DES-009 9.13: level titles wrap inside the row at 200 % zoom", () => {
    setup({ course: TWO_LEVELS, completed: A1_IDS });
    const picker = openPicker();
    for (const row of within(picker).getAllByRole("button", { name: /^[AB][12] · / })) {
      const title = row.querySelector(".text-body-lg")!;
      expect(title).toHaveClass("wrap-break-word", "hyphens-auto");
      expect(title.parentElement).toHaveClass("min-w-0", "flex-1");
    }
  });

  it("PD-099: a visible 44 px Close keeps the level as it was", async () => {
    const { user } = setup({ course: TWO_LEVELS, completed: A1_IDS });
    const picker = openPicker();
    const close = within(picker).getByRole("button", { name: "Close" });
    expect(close).toHaveClass("min-h-11");
    await user.click(close);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(expandedOf("A2")).toBe("true");
    expect(expandedOf("A1")).toBe("false");
  });

  it("any level with content can be expanded: completed and locked ones too", async () => {
    const { user } = setup({ course: TWO_LEVELS, completed: A1_IDS });
    await user.click(levelButton(/^A1 ·/));
    expect(levelButton(/^A1 ·/)).toHaveAttribute("aria-expanded", "true");
    expect(expandedOf("A2")).toBe("true");
    await user.click(within(openPicker()).getByRole("button", { name: /^A1 · / }));
    expect(expandedOf("A2")).toBe("false");
    expect(nodeControls().map((c) => c.getAttribute("data-state"))).toEqual(
      Array(4).fill("completed"),
    );
  });

  it("every lesson completed: the last level with content is open", () => {
    setup({ course: TWO_LEVELS, completed: allLessonIds(TWO_LEVELS) });
    expect(levelButton(/^A1 ·/)).toHaveAttribute("aria-expanded", "false");
    expect(expandedOf("A2")).toBe("true");
    expect(within(levelSection("A2")).getByRole("heading", { level: 2 })).toHaveTextContent(
      "4 of 4 lessons completed",
    );
  });

  it("large course (5 levels × 18 units × 5 lessons): only the current level's nodes render", () => {
    const course = makeLevelCourse({ A1: 18, A2: 18, B1: 18, B2: 18, C1: 18 }, 5);
    expect(course.units).toHaveLength(90);
    const done = [...lessonIdsOfLevel(course, "A1"), ...lessonIdsOfLevel(course, "A2")];
    setup({ course, completed: done });
    expect(nodeControls()).toHaveLength(90);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(90);
    expect(items.every((li) => levelSection("B1").contains(li))).toBe(true);
    expect(node(/^Unit 1, Lesson 1: B1 U1 L1, up next/)).toHaveAttribute(
      "href",
      `/lesson/${lessonIdOf("B1", 1, 1)}`,
    );
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(18);
  });

  it("large course, new learner: only A1's 90 nodes", () => {
    const course = makeLevelCourse({ A1: 18, A2: 18, B1: 18, B2: 18, C1: 18 }, 5);
    setup({ course });
    expect(nodeControls()).toHaveLength(90);
    expect(screen.getAllByRole("listitem").every((li) => levelSection("A1").contains(li))).toBe(
      true,
    );
  });
});

describe("finishing a level without a reload (GAM-010 AC9)", () => {
  it("the finished level collapses as completed and the next opens with lesson 1 up next", async () => {
    const { user, rerenderWith } = setup({ course: TWO_LEVELS, completed: A1_IDS.slice(0, 3) });
    // The learner opened A2 by hand, then finishes A1's last lesson.
    await user.click(levelButton(/^A2 ·/));
    rerenderWith(A1_IDS);
    expect(levelSection("A1")).toHaveAttribute("data-level-state", "completed");
    expect(levelButton(/^A1 ·/)).toHaveAttribute("aria-expanded", "false");
    expect(levelButton(/^A1 ·/)).toHaveAccessibleName(/4 of 4 lessons completed/);
    expect(expandedOf("A2")).toBe("true");
    expect(node(/^Unit 1, Lesson 1: A2 U1 L1, up next/)).toBeInTheDocument();
    // Toggling still works after the reset.
    await user.click(levelButton(/^A1 ·/));
    expect(levelButton(/^A1 ·/)).toHaveAttribute("aria-expanded", "true");
    expect(expandedOf("A2")).toBe("true");
  });

  it("a finished lesson inside the level keeps the learner's toggles", async () => {
    const { user, rerenderWith } = setup({ course: TWO_LEVELS });
    await user.click(levelButton(/^A2 ·/));
    rerenderWith(A1_IDS.slice(0, 1));
    expect(expandedOf("A1")).toBe("true");
    expect(levelButton(/^A2 ·/)).toHaveAttribute("aria-expanded", "true");
  });
});

describe("scroll to the next lesson on open (GAM-010 AC8, FIX-002)", () => {
  const originalScrollTo = window.scrollTo;
  afterEach(() => {
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      writable: true,
      value: originalScrollTo,
    });
    delete (window as Partial<Window>).matchMedia;
  });

  function mockLayout(reduce: boolean) {
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      top: 900,
      height: 80,
      width: 176,
      left: 0,
      right: 176,
      bottom: 980,
      x: 0,
      y: 900,
      toJSON: () => ({}),
    } as DOMRect);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(600);
    vi.spyOn(window, "scrollY", "get").mockReturnValue(100);
    const scroll = vi.fn();
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      writable: true,
      value: scroll,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (query: string) => ({ matches: reduce, media: query }) as MediaQueryList,
    });
    return { scroll, rect };
  }

  it("centres the available node of the current level, once, without moving focus", async () => {
    const intoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: intoView,
    });
    const { scroll, rect } = mockLayout(false);
    const { user, rerenderWith } = setup({ course: TWO_LEVELS, completed: A1_IDS });
    expect(rect.mock.contexts).toContain(node(/^Unit 1, Lesson 1: A2 U1 L1, up next/));
    expect(scroll).toHaveBeenCalledExactlyOnceWith({ top: 740, behavior: "smooth" });
    expect(intoView).not.toHaveBeenCalled();
    expect(document.body).toHaveFocus();
    rerenderWith([...A1_IDS, lessonIdOf("A2", 1, 1)]);
    expect(scroll).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(levelButton(/^A1 ·/)).toHaveFocus();
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
  });

  it("jumps without animation under reduced motion", () => {
    const { scroll } = mockLayout(true);
    setup();
    expect(scroll).toHaveBeenCalledWith({ top: 740, behavior: "auto" });
  });

  it("FIX-009: centres below the sticky top bar, the header card stays clear of it", () => {
    const { scroll, rect } = mockLayout(false);
    // As on Learn: a sticky 64 px top bar, then the path.
    const page = document.createElement("div");
    const bar = document.createElement("section");
    bar.style.position = "sticky";
    bar.style.top = "0px";
    const host = document.createElement("div");
    page.append(bar, host);
    document.body.append(page);
    const box = (top: number, height: number) =>
      ({
        top,
        height,
        bottom: top + height,
        width: 176,
        left: 0,
        right: 176,
        x: 0,
        y: top,
      }) as DOMRect;
    rect.mockImplementation(function (this: HTMLElement) {
      if (this === bar) return box(0, 64);
      // Header cards 150 px above the node (900..980).
      if (this.hasAttribute("data-path-header")) return box(670, 80);
      return box(900, 80);
    });
    render(
      <SkillPathView
        {...viewProps(TWO_LEVELS, A1_IDS, null)}
        canStartLesson
        onLockedLesson={vi.fn()}
      />,
      { container: host },
    );
    // The current level's header and its unit card are the headers it respects.
    expect(levelSection("A2").querySelectorAll("[data-path-header]").length).toBeGreaterThan(1);
    // Centred in 64..600 (centre 332) the scroll would be 100 + 940 - 332 = 708, leaving
    // the headers at 62..142, under the bar. Instead they end 12 px below it.
    expect(scroll).toHaveBeenCalledExactlyOnceWith({
      top: 100 + 670 - 64 - HEADER_CLEARANCE,
      behavior: "smooth",
    });
    page.remove();
  });
});

describe("GAM-008 rules on a course with levels (GAM-010 AC10, AC12, AC13)", () => {
  it("0 hearts: playable nodes open the out-of-hearts dialog", async () => {
    const { user } = setup({ canStartLesson: false, heartRefillText: "Next heart in 1 h" });
    const start = node(/^Unit 1, Lesson 1: Hallo!, up next/);
    expect(start.tagName).toBe("BUTTON");
    await user.click(start);
    expect(screen.getByRole("dialog", { name: "You're out of hearts" })).toHaveTextContent(
      "Next heart in 1 h",
    );
  });

  it("states are shown by icon and text", () => {
    setup({ completed: DE_IDS.slice(0, 1) });
    const [done, next, locked] = nodeControls();
    expect(done!.querySelector("[data-icon='check']")).not.toBeNull();
    // DES-004 4.07: the state is told by the icon (and the name), not by words under it.
    expect(done).toHaveAccessibleName(/completed/);
    expect(next!.querySelector("[data-icon='star']")).not.toBeNull();
    expect(locked!.querySelector("[data-icon='lock']")).not.toBeNull();
    expect(locked).toHaveAccessibleName(/locked$/);
  });

  it("results-error fallback: no results gives Unit 1, Lesson 1 up next, the rest locked", () => {
    setup({ completed: [] });
    expect(nodeControls().map((c) => c.getAttribute("data-state"))).toEqual([
      "available",
      "locked",
      "locked",
      "locked",
    ]);
  });

  it("375 px: headers wrap, tap targets ≥ 48 px, bottom-nav padding, no colour literals", async () => {
    const { container, user } = setup({ course: TWO_LEVELS, completed: A1_IDS.slice(0, 1) });
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("overflow-x-hidden");
    expect(root.className).toMatch(/pb-\[calc\(env\(safe-area-inset-bottom\)\+7rem\)\]/);
    for (const button of screen.getAllByRole("button", { name: /^A[12] ·/ })) {
      expect(button.className).toContain("min-h-12");
      expect(button.className).toContain("w-full");
      expect(button.querySelector(".break-words")).not.toBeNull();
    }
    for (const c of nodeControls()) expect(c.className).toContain("w-40");
    const colour = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i;
    expect(container.innerHTML).not.toMatch(colour);
    await user.click(levelButton(/^A2 ·/));
    expect(container.innerHTML).not.toMatch(colour);
  });

  it("courses without levels (en-es) keep the GAM-008 layout: no level header", () => {
    setup({ course: unitOneCourse });
    expect(screen.queryAllByRole("button", { expanded: true })).toHaveLength(0);
    expect(screen.queryAllByRole("button", { expanded: false })).toHaveLength(0);
    expect(screen.getByRole("heading", { level: 2, name: "First Steps" })).toBeInTheDocument();
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
    node("Lesson 1: Hello!, up next. Start");
  });
});

describe("SkillPath container with the German fixture course", () => {
  const NOW = new Date("2026-11-12T12:00:00.000Z");
  let session: ReturnType<typeof createStubSession>;

  beforeEach(() => {
    session = createStubSession();
    mocks.session = session;
    session.progress.listLessonResults.mockResolvedValue([]);
    session.progress.getHearts.mockResolvedValue(createFullHearts(NOW));
    session.profile.findSettings.mockResolvedValue(null);
  });

  function results(...lessonIds: string[]) {
    return lessonIds.map((lessonId) =>
      makeResult({
        courseId: DE.id,
        unitId: DE.units.find((u) => u.lessons.some((l) => l.id === lessonId))!.id,
        lessonId,
        localDate: "2026-11-12",
      }),
    );
  }

  function setupContainer(props: Partial<SkillPathProps> = {}) {
    const repo = createGermanFixtureRepository();
    return renderWithQueryClient(
      <ToastProvider>
        <SkillPath courseId={DE.id} loadCourse={repo.getCourse} timeZone="UTC" {...props} />
      </ToastProvider>,
    );
  }

  it("renders levels from the content repository and updates without a reload", async () => {
    session.progress.listLessonResults.mockResolvedValue(results(DE_IDS[0]!));
    const { client } = setupContainer();
    expect(
      await screen.findByRole("link", { name: /^Unit 1, Lesson 2: How Are You\?, up next/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /^A1 · Beginner, 1 of 4/ })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "A2 · Elementary" })).toBeInTheDocument();

    session.progress.listLessonResults.mockResolvedValue(results(...DE_IDS.slice(0, 2)));
    await act(() => client.invalidateQueries({ queryKey: queryKeys.progress(DE.id) }));
    expect(
      await screen.findByRole("link", { name: /^Unit 2, Lesson 1: Bread, up next/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /^A1 · Beginner, 2 of 4/ }),
    ).toBeInTheDocument();
  });

  it("a locked node shows the unit-and-lesson toast", async () => {
    const user = userEvent.setup();
    setupContainer();
    await user.click(await screen.findByRole("button", { name: /^Unit 2, Lesson 2: Please/ }));
    expect(
      await screen.findByText("Finish Unit 1, Lesson 1 to unlock this one."),
    ).toBeInTheDocument();
  });
});

describe("redesign v2 headers (GAM-012 AC2, AC5)", () => {
  it("unit banners: 'Unit 1' eyebrow (no level), text-heading title, 4 px bar + '0 of 2' (DES-004 4.05)", () => {
    setup();
    const h3 = screen.getAllByRole("heading", { level: 3 })[0]!;
    expect(h3).toHaveAccessibleName(/^Unit 1: /);
    const banner = h3.parentElement!;
    expect(banner).toHaveClass("bg-primary", "rounded-banner", "p-5");
    expect(banner).toHaveTextContent(/^Unit 1/);
    expect(banner).not.toHaveTextContent(/Level A1/);
    expect(h3.querySelector(".text-heading")).not.toBeNull();
    const caption = within(banner).getByText(/^0 of 2$/);
    expect(caption.parentElement).toHaveTextContent("0 of 2 lessons completed");
    expect(banner.querySelector(".h-1")).not.toBeNull();
  });

  it("collapsed level headers: white card button, display-font title, progress as the eyebrow", () => {
    setup({ course: TWO_LEVELS });
    const button = within(levelSection("A2")).getAllByRole("button")[0]!;
    expect(button).toHaveClass("bg-surface", "shadow-3d-card", "min-h-12");
    expect(button).toHaveAccessibleName(/^A2 · Elementary, \d+ of \d+ lessons completed$/);
    expect(within(button).getByText("A2 · Elementary")).toHaveClass("font-display");
  });
});

describe("course name in the unit eyebrow on a course with levels (GAM-017)", () => {
  it("h3 name stays 'Unit 1: <title>'; the course part is hidden from it", () => {
    const course = { ...makeLevelCourse({ A1: 2 }), title: "telc B1 Exam Prep" };
    setup({ course });
    const h3s = screen.getAllByRole("heading", { level: 3 });
    expect(h3s[0]).toHaveAccessibleName("Unit 1: A1 Unit 1");
    expect(within(h3s[0]!).getByTestId("unit-eyebrow")).toHaveTextContent(
      "telc B1 Exam Prep · Unit 1",
      { normalizeWhitespace: true },
    );
  });
});
