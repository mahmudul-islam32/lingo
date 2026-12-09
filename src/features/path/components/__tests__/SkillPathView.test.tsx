import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CourseSchema, type Course, type PathNode } from "@/contracts";
import { ToastProvider, useToast } from "@/components/ui";
import {
  SKELETON_NODE_COUNT,
  SkillPathError,
  SkillPathSkeleton,
  SkillPathView,
  computePathNodes,
  pathCopy,
  type SkillPathViewProps,
} from "@/features/path";
import { L, twoUnitCourse, unitOneCourse } from "../../rules/__tests__/fixtures";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}));

const TITLES = ["Hello!", "Nice to Meet You", "At the Café", "Count It", "Around Town"];

/** Records followed links and stops jsdom's (unimplemented) navigation. */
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

function setup(
  props: Partial<SkillPathViewProps> & { completed?: string[]; active?: string | null } = {},
) {
  const { completed = [], active = null, ...rest } = props;
  const course = rest.course ?? unitOneCourse;
  const onLockedLesson = vi.fn<SkillPathViewProps["onLockedLesson"]>();
  const onNavigate = vi.fn<NonNullable<SkillPathViewProps["onNavigate"]>>();
  const user = userEvent.setup();
  const view = render(
    <SkillPathView
      course={course}
      nodes={computePathNodes(course, completed, active)}
      canStartLesson
      heartRefillText="Next heart in 3 h 12 min"
      onLockedLesson={onLockedLesson}
      onNavigate={onNavigate}
      {...rest}
    />,
  );
  return { user, onLockedLesson, onNavigate, ...view };
}

/** A node control (link or button) by its accessible name. */
function node(name: string | RegExp): HTMLElement {
  const matches = [
    ...screen.queryAllByRole("link", { name }),
    ...screen.queryAllByRole("button", { name }),
  ];
  expect(matches, `one node named ${String(name)}`).toHaveLength(1);
  return matches[0]!;
}
function expectNames(elements: HTMLElement[], names: string[]) {
  expect(elements).toHaveLength(names.length);
  elements.forEach((element, i) => expect(element).toHaveAccessibleName(names[i]));
}
const queryNode = (name: string | RegExp) =>
  [...screen.queryAllByRole("link", { name }), ...screen.queryAllByRole("button", { name })][0] ??
  null;
const controls = (listName = "First Steps") =>
  within(screen.getByRole("list", { name: listName }))
    .getAllByRole("listitem")
    .map((item) => item.firstElementChild as HTMLElement);

describe("SkillPathView: structure (AC4)", () => {
  it("shows the unit header with its title and completed count", () => {
    setup({ completed: [L[0], L[1]] });
    expect(screen.getByRole("heading", { level: 2, name: "First Steps" })).toBeInTheDocument();
    expect(screen.getByText("2 of 5 lessons completed")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "First Steps" })).toBeInTheDocument();
  });

  it("renders the 5 lessons as an ordered list with number and title visible", () => {
    setup();
    const list = screen.getByRole("list", { name: "First Steps" });
    expect(list.tagName).toBe("OL");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(5);
    items.forEach((item, i) => {
      expect(item).toHaveTextContent(`Lesson ${i + 1}`);
      expect(item).toHaveTextContent(TITLES[i]!);
    });
  });

  it("playable nodes are links to /lesson/<id>; done nodes open a popover; locked are buttons", () => {
    setup({ completed: [L[0]] });
    const [done, next, ...locked] = controls();
    // DES-004 4.10: a done node is a button with a dialog popup.
    expect(done!.tagName).toBe("BUTTON");
    expect(done).toHaveAttribute("aria-haspopup", "dialog");
    expect(done).toHaveAttribute("aria-expanded", "false");
    expect(next).toHaveRole("link");
    expect(next).toHaveAttribute("href", `/lesson/${L[1]}`);
    for (const c of locked) {
      expect(c.tagName).toBe("BUTTON");
      expect(c).toHaveAttribute("type", "button");
      expect(c).not.toBeDisabled();
    }
  });

  it("every node is reachable with Tab, in order, locked ones included (AC8)", async () => {
    const { user } = setup({ completed: [L[0]] });
    for (const c of controls()) {
      await user.tab();
      expect(c).toHaveFocus();
    }
  });

  it("zigzags nodes by 0, 56, 80, 56, 0 px in flow layout (DES-004 4.06, 4.13)", () => {
    setup();
    const items = within(screen.getByRole("list", { name: "First Steps" })).getAllByRole(
      "listitem",
    );
    const offsets = items.map((li) => li.className.match(/(-?translate-x-\d+)/)?.[1] ?? "none");
    expect(offsets).toEqual([
      "translate-x-0",
      "translate-x-14",
      "translate-x-20",
      "translate-x-14",
      "translate-x-0",
    ]);
    // Flow layout: a two-line title pushes the next node down (no absolute positions).
    for (const li of items) {
      expect(li).toHaveClass("flex", "min-h-28", "flex-col", "items-center", "pb-3");
      expect(li.className).not.toMatch(/(^|\s)absolute/);
    }
  });

  it("leaves room for the bottom navigation and prevents horizontal scrolling (AC16)", () => {
    const { container } = setup();
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("overflow-x-hidden");
    expect(root.className).toContain("max-w-md");
    expect(root.className).toMatch(/pb-\[calc\(env\(safe-area-inset-bottom\)\+7rem\)\]/);
  });

  it("node discs are 72 px and the tap targets wrap them (AC16; DES-004 4.06)", () => {
    setup();
    for (const c of controls()) expect(c).toHaveClass("w-40");
    for (const disc of screen.getAllByTestId("path-node-disc")) {
      expect(disc).toHaveClass("size-18");
    }
  });

  it("exactly one visible text block, the title, under each node (DES-004 4.07)", () => {
    setup({ completed: [L[0]] });
    controls().forEach((control, i) => {
      const visible = Array.from(
        control.querySelectorAll<HTMLElement>(':scope > [aria-hidden="true"]'),
      ).filter(
        (el) => el.dataset.testid !== "path-node-disc" && el.dataset.testid !== "path-node-pill",
      );
      expect(visible).toHaveLength(1);
      expect(visible[0]).toHaveTextContent(TITLES[i]!, { normalizeWhitespace: true });
      expect(visible[0]).toHaveClass("line-clamp-2", "max-w-40", "text-body", "font-semibold");
      expect(visible[0]).toHaveClass(i >= 2 ? "text-fg-muted" : "text-fg");
    });
    expect(screen.queryByText("Lesson 2", { exact: true })).toBeNull();
  });

  it("uses no colour literals (AC17)", () => {
    const { container } = setup({ completed: [L[0]], active: L[1] });
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});

describe("SkillPathView: states and accessible names (AC5, AC6)", () => {
  it.each<{ state: PathNode["state"]; text: string; icon: string | null; suffix: string }>([
    { state: "completed", text: "Completed", icon: "check", suffix: "completed. Start again" },
    { state: "available", text: "Start", icon: null, suffix: "up next. Start" },
    { state: "locked", text: "Locked", icon: "lock", suffix: "locked" },
    { state: "in_progress", text: "Continue", icon: "half-ring", suffix: "in progress. Continue" },
  ])("$state: icon and text '$text', name ', $suffix'", ({ state, text, icon, suffix }) => {
    // L1 completed, L2 in progress or available, L3 locked.
    setup({ completed: [L[0]], active: state === "in_progress" ? L[1] : null });
    const index = { completed: 0, available: 1, in_progress: 1, locked: 2 }[state];
    const control = node(`Lesson ${index + 1}: ${TITLES[index]}, ${suffix}`);
    expect(control).toHaveAttribute("data-state", state);
    // DES-004 4.07: the state word is in the name only, not shown.
    expect(within(control).getByTestId("path-node-title")).not.toHaveTextContent(text);
    if (icon) {
      expect(control.querySelector(`[data-icon="${icon}"]`)).not.toBeNull();
    } else {
      // Available (GAM-012): a white star on the coral disc with its halo.
      expect(control.querySelector('[data-icon="star"]')).not.toBeNull();
      expect(within(control).getByTestId("path-node-disc").className).toContain(
        "shadow-3d-node-current",
      );
    }
  });

  it("completed nodes offer 'Start again' in their popover (AC7; DES-004 4.10)", async () => {
    const { user } = setup({ completed: [L[0]] });
    const done = node("Lesson 1: Hello!, completed. Start again");
    await user.click(done);
    const popover = screen.getByRole("dialog", { name: "Hello!" });
    expect(done).toHaveAttribute("aria-expanded", "true");
    expect(popover).toHaveTextContent("Completed");
    const again = within(popover).getByRole("link", { name: "Start again" });
    expect(again).toHaveAttribute("href", `/lesson/${L[0]}`);
    expect(again).toHaveFocus();
  });

  it("the done-node popover traps Tab and Escape returns focus to the node (DES-004 4.10)", async () => {
    const { user } = setup({ completed: [L[0]] });
    const done = node(/^Lesson 1:/);
    done.focus();
    await user.keyboard("{Enter}");
    const again = within(screen.getByRole("dialog", { name: "Hello!" })).getByRole("link");
    expect(again).toHaveFocus();
    await user.tab();
    expect(again).toHaveFocus();
    await user.tab({ shift: true });
    expect(again).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(done).toHaveFocus();
    expect(done).toHaveAttribute("aria-expanded", "false");
  });

  it("a tap outside closes the popover and returns focus to the node", async () => {
    const { user } = setup({ completed: [L[0]] });
    const done = node(/^Lesson 1:/);
    await user.click(done);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("heading", { level: 2, name: "First Steps" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(done).toHaveFocus();
  });

  it("names every node of a new learner", () => {
    setup();
    expectNames(controls(), [
      "Lesson 1: Hello!, up next. Start",
      "Lesson 2: Nice to Meet You, locked",
      "Lesson 3: At the Café, locked",
      "Lesson 4: Count It, locked",
      "Lesson 5: Around Town, locked",
    ]);
  });

  it.each<[string, string[], string | null]>([
    ["new learner", [], null],
    ["one done, one in progress", [L[0]], L[1]],
    ["all done", [...L], null],
  ])(
    "label in name (WCAG 2.5.3, FIX-002), %s: no aria-label, the name contains the visible text in order",
    (_, completed, active) => {
      setup({ completed, active });
      const normalise = (text: string) =>
        text
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, " ")
          .trim();
      for (const control of controls()) {
        expect(control).not.toHaveAttribute("aria-label");
        expect(control).not.toHaveAttribute("aria-labelledby");
        // DES-004: the one visible line is the title, and it is part of the name.
        const visible = within(control).getByTestId("path-node-title");
        const hidden = control.querySelector(".sr-only");
        expect(control).toHaveAccessibleName(hidden!.textContent!);
        const name = ` ${normalise(hidden!.textContent!)} `;
        expect(name).toContain(` ${normalise(visible.textContent!)} `);
      }
    },
  );

  it("the 'No hearts left' hint is the description, not part of the name", () => {
    setup({ canStartLesson: false });
    const control = node("Lesson 1: Hello!, up next. Start");
    expect(control).toHaveAccessibleDescription("No hearts left");
  });

  it("all 5 done: every node completed, none up next", () => {
    setup({ completed: [...L] });
    expect(screen.getByText("5 of 5 lessons completed")).toBeInTheDocument();
    for (const c of controls()) expect(c).toHaveAttribute("data-state", "completed");
    expect(queryNode(/up next/)).toBeNull();
  });

  it("only locked nodes are aria-disabled", () => {
    setup({ completed: [L[0]] });
    const [done, next, ...locked] = controls();
    expect(done).not.toHaveAttribute("aria-disabled");
    expect(next).not.toHaveAttribute("aria-disabled");
    for (const c of locked) expect(c).toHaveAttribute("aria-disabled", "true");
  });
});

describe("SkillPathView: activation (AC7, AC8)", () => {
  it("click on the available node follows /lesson/<id> once", async () => {
    const { user, onNavigate, onLockedLesson } = setup();
    await user.click(node(/^Lesson 1:/));
    expect(followed).toEqual([`/lesson/${L[0]}`]);
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(L[0]);
    expect(onLockedLesson).not.toHaveBeenCalled();
  });

  it.each(["{Enter}", " "])("keyboard %s on a completed node opens it", async (key) => {
    const { user, onNavigate } = setup({ completed: [L[0]] });
    node(/^Lesson 1:/).focus();
    await user.keyboard(key); // opens the popover, focus on "Start again"
    await user.keyboard(key);
    expect(followed).toEqual([`/lesson/${L[0]}`]);
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(L[0]);
  });

  it("other keys on a link do nothing", async () => {
    const { user } = setup();
    node(/^Lesson 1:/).focus();
    await user.keyboard("a");
    expect(followed).toEqual([]);
  });

  it("an in-progress node opens the lesson", async () => {
    const { user } = setup({ active: L[0] });
    await user.click(node("Lesson 1: Hello!, in progress. Continue"));
    expect(followed).toEqual([`/lesson/${L[0]}`]);
  });

  it("works without an onNavigate callback", async () => {
    const { user } = setup({ onNavigate: undefined });
    await user.click(node(/^Lesson 1:/));
    expect(followed).toEqual([`/lesson/${L[0]}`]);
  });

  it.each(["click", "{Enter}", " "])(
    "a locked node (%s) asks to finish the available lesson and does not navigate",
    async (how) => {
      const { user, onNavigate, onLockedLesson } = setup({ completed: [L[0]] });
      const target = node(/^Lesson 4:/);
      if (how === "click") await user.click(target);
      else {
        target.focus();
        await user.keyboard(how);
      }
      expect(followed).toEqual([]);
      expect(onNavigate).not.toHaveBeenCalled();
      expect(onLockedLesson).toHaveBeenCalledExactlyOnceWith(
        "Finish Lesson 2 to unlock this one.",
        L[3],
      );
      expect(target).toHaveFocus();
    },
  );

  it("out-of-order results: locked toast names the available lesson", async () => {
    const { user, onLockedLesson } = setup({ completed: [L[0], L[2]] });
    expect(node(/^Lesson 3:/)).toHaveAttribute("data-state", "completed");
    await user.click(node(/^Lesson 5:/));
    expect(onLockedLesson).toHaveBeenCalledWith("Finish Lesson 2 to unlock this one.", L[4]);
  });

  it("shows the locked message as a toast through useToast", async () => {
    function Harness() {
      const toast = useToast();
      return (
        <SkillPathView
          course={unitOneCourse}
          nodes={computePathNodes(unitOneCourse, [], null)}
          canStartLesson
          onLockedLesson={(message) => toast.show({ title: message })}
        />
      );
    }
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>,
    );
    await user.click(node(/^Lesson 3:/));
    expect(screen.getByRole("status")).toHaveTextContent("Finish Lesson 1 to unlock this one.");
  });

  it("a locked node with no frontier falls back to a generic message", async () => {
    const nodes: PathNode[] = [{ lessonId: L[0], unitId: "unit-1", state: "locked" }];
    const { user, onLockedLesson } = setup({ nodes });
    await user.click(node(/^Lesson 1:/));
    expect(onLockedLesson).toHaveBeenCalledWith(
      "Finish the earlier lessons to unlock this one.",
      L[0],
    );
  });

  it("a frontier outside the course falls back to the generic message", async () => {
    const nodes: PathNode[] = [
      { lessonId: "orphan", unitId: "unit-x", state: "available" },
      { lessonId: L[0], unitId: "unit-1", state: "locked" },
    ];
    const { user, onLockedLesson } = setup({ nodes });
    expect(queryNode(/orphan/)).toBeNull();
    await user.click(node(/^Lesson 1:/));
    expect(onLockedLesson).toHaveBeenCalledWith(
      "Finish the earlier lessons to unlock this one.",
      L[0],
    );
  });
});

describe("SkillPathView: 0-hearts gate (AC9, AC10)", () => {
  it("not-completed playable nodes become buttons with 'No hearts left' and an outlined heart", () => {
    setup({ completed: [L[0]], canStartLesson: false });
    const [done, next, locked] = controls();
    expect(next!.tagName).toBe("BUTTON");
    expect(next).not.toHaveAttribute("href");
    expect(next).not.toHaveAttribute("aria-disabled");
    expect(next).toHaveTextContent("No hearts left");
    expect(next!.querySelector('svg[data-filled="false"]')).not.toBeNull();
    expect(next).toHaveAccessibleDescription("No hearts left");
    // GAM-011 AC15, AC16: a completed node still opens (popover) and says practice earns hearts.
    expect(done).toHaveAttribute("aria-haspopup", "dialog");
    expect(done).not.toHaveTextContent("No hearts left");
    expect(done).toHaveTextContent(pathCopy.PRACTICE_EARNS_HEARTS_TEXT);
    expect(done).toHaveAccessibleDescription("Practice: earns hearts");
    expect(locked).not.toHaveTextContent("No hearts left");
    expect(locked).not.toHaveAttribute("aria-describedby");
  });

  it("hides the hints when hearts are available", () => {
    setup({ completed: [L[0]] });
    expect(screen.queryByText("No hearts left")).toBeNull();
    expect(screen.queryByText(pathCopy.PRACTICE_EARNS_HEARTS_TEXT)).toBeNull();
    expect(node(/^Lesson 1:/)).not.toHaveAttribute("aria-describedby");
  });

  it("activating an up-next node opens the dialog with the practice line (GAM-011 AC17)", async () => {
    const { user, onNavigate } = setup({ completed: [L[0]], canStartLesson: false });
    await user.click(node(/^Lesson 2:/));
    expect(followed).toEqual([]);
    expect(onNavigate).not.toHaveBeenCalled();
    const dialog = screen.getByRole("dialog", { name: "You're out of hearts" });
    expect(dialog).toHaveAccessibleDescription(
      "Next heart in 3 h 12 min Practise a finished lesson to earn hearts.",
    );
    const buttons = within(dialog).getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("OK");
    expect(buttons[0]).toHaveFocus();
    expect(dialog).not.toHaveTextContent(/buy|purchase|gems|shop/i);
  });

  it("without a completed lesson the dialog has no practice line (GAM-011 AC17)", async () => {
    const { user } = setup({ canStartLesson: false });
    await user.click(node(/^Lesson 1:/));
    const dialog = screen.getByRole("dialog", { name: "You're out of hearts" });
    expect(dialog).toHaveAccessibleDescription("Next heart in 3 h 12 min");
    expect(dialog).not.toHaveTextContent(/practi[cs]e/i);
  });

  it("activating a completed node at 0 hearts opens the lesson (practice, GAM-011 AC15)", async () => {
    const { user, onNavigate } = setup({ completed: [L[0]], canStartLesson: false });
    await user.click(node(/^Lesson 1:/));
    expect(screen.queryByRole("dialog", { name: "You're out of hearts" })).toBeNull();
    await user.click(screen.getByRole("link", { name: "Start again" }));
    expect(followed).toEqual([`/lesson/${L[0]}`]);
    expect(onNavigate).toHaveBeenCalledWith(L[0]);
  });

  it("OK closes the dialog and returns focus to the node (keyboard)", async () => {
    const { user } = setup({ completed: [L[0]], canStartLesson: false });
    const target = node(/^Lesson 2:/);
    target.focus();
    await user.keyboard(" ");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(target).toHaveFocus();
  });

  it("Escape closes the dialog and returns focus to the node", async () => {
    const { user } = setup({ completed: [L[0]], canStartLesson: false });
    const target = node(/^Lesson 2:/);
    await user.click(target);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(target).toHaveFocus();
  });

  it("locked nodes still show the locked toast at 0 hearts", async () => {
    const { user, onLockedLesson } = setup({ canStartLesson: false });
    await user.click(node(/^Lesson 2:/));
    expect(onLockedLesson).toHaveBeenCalledWith("Finish Lesson 1 to unlock this one.", L[1]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("falls back to a neutral refill text without heartRefillText", async () => {
    const { user } = setup({ canStartLesson: false, heartRefillText: null });
    await user.click(node(/^Lesson 1:/));
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(pathCopy.OUT_OF_HEARTS_FALLBACK);
  });
});

describe("SkillPathView: scroll to the next lesson (AC11, AC12, FIX-002)", () => {
  const RECT = { top: 900, height: 80, width: 176 } as const;

  /** Gives the nodes a layout (jsdom has none) and records window.scrollTo. */
  function mockMotion(reduce: boolean | null) {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      ...RECT,
      left: 0,
      right: RECT.width,
      bottom: RECT.top + RECT.height,
      x: 0,
      y: RECT.top,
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
    if (reduce !== null) {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        writable: true,
        value: (query: string) =>
          ({ matches: reduce && query.includes("reduce"), media: query }) as MediaQueryList,
      });
    }
    return scroll;
  }

  const intoView = vi.fn();
  const originalScrollTo = window.scrollTo;
  beforeEach(() => {
    intoView.mockClear();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: intoView,
    });
  });

  afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
    delete (window as Partial<Window>).matchMedia;
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      writable: true,
      value: originalScrollTo,
    });
  });

  // Centre: scrollY + top - (innerHeight - height) / 2 = 100 + 900 - 260.
  const CENTRED = 740;

  it("smooth-scrolls the window so the available node is centred", () => {
    const scroll = mockMotion(false);
    setup({ completed: [L[0]] });
    expect(scroll).toHaveBeenCalledExactlyOnceWith({ top: CENTRED, behavior: "smooth" });
  });

  it("never calls scrollIntoView, which would move Chromium's Tab starting point", () => {
    mockMotion(false);
    setup({ completed: [L[0]] });
    expect(intoView).not.toHaveBeenCalled();
  });

  it("leaves focus and the Tab order alone: the first Tab goes to the first node", async () => {
    mockMotion(false);
    const { user } = setup({ completed: [L[0]] });
    expect(document.body).toHaveFocus();
    await user.tab();
    expect(node(/^Lesson 1:/)).toHaveFocus();
  });

  it("scrolls to the frontier button at 0 hearts too", () => {
    const scroll = mockMotion(false);
    const rect = vi.mocked(HTMLElement.prototype.getBoundingClientRect);
    setup({ completed: [L[0]], canStartLesson: false });
    expect(rect.mock.contexts).toContain(node(/^Lesson 2:/));
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it("jumps without animation under prefers-reduced-motion", () => {
    const scroll = mockMotion(true);
    setup();
    expect(scroll).toHaveBeenCalledWith({ top: CENTRED, behavior: "auto" });
  });

  it("scrolls smoothly when matchMedia is missing", () => {
    const scroll = mockMotion(null);
    setup();
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
  });

  it("does not scroll when everything is completed", () => {
    const scroll = mockMotion(false);
    setup({ completed: [...L] });
    expect(scroll).not.toHaveBeenCalled();
  });

  it("does not scroll when the nodes have no layout (jsdom, hidden)", () => {
    const scroll = vi.fn();
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      writable: true,
      value: scroll,
    });
    expect(() => setup()).not.toThrow();
    expect(scroll).not.toHaveBeenCalled();
  });

  it("updates without a reload after finishing a lesson, without scrolling again", () => {
    const scroll = mockMotion(false);
    const { rerender, onLockedLesson } = setup();
    rerender(
      <SkillPathView
        course={unitOneCourse}
        nodes={computePathNodes(unitOneCourse, [L[0]], null)}
        canStartLesson
        onLockedLesson={onLockedLesson}
      />,
    );
    expect(node(/^Lesson 1:/)).toHaveAttribute("data-state", "completed");
    expect(node(/^Lesson 2:/)).toHaveAttribute("data-state", "available");
    expect(node(/^Lesson 2:/)).toHaveAttribute("href", `/lesson/${L[1]}`);
    expect(screen.getByText("1 of 5 lessons completed")).toBeInTheDocument();
    expect(scroll).toHaveBeenCalledTimes(1);
  });
});

describe("SkillPathView: auto-scroll settled signal (FIX-006)", () => {
  /** Manual animation frames. */
  function frames() {
    const queue: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      queue.push(cb);
      return queue.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {
      queue.length = 0;
    });
    return () => queue.splice(0).forEach((cb) => cb(0));
  }
  const root = (container: HTMLElement) => container.querySelector("[data-auto-scroll]");
  const originalScrollTo = window.scrollTo;

  afterEach(() => {
    Reflect.deleteProperty(document.documentElement, "scrollHeight");
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      writable: true,
      value: originalScrollTo,
    });
  });

  it("is settled at once when there is nothing to scroll to (no layout or no frontier)", () => {
    frames();
    expect(root(setup().container)).toHaveAttribute("data-auto-scroll", "settled");
  });

  it("is settled at once when everything is completed", () => {
    frames();
    const { container } = setup({ completed: [...L] });
    expect(root(container)).toHaveAttribute("data-auto-scroll", "settled");
  });

  it("goes pending → settled once the window reaches the centred position", () => {
    const frame = frames();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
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
    let y = 100;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 3000,
    });
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
    const { container, rerender, onLockedLesson } = setup({ completed: [L[0]] });
    expect(root(container)).toHaveAttribute("data-auto-scroll", "pending");
    y = 400; // smooth scroll under way
    frame();
    y = 740; // arrived (100 + 900 - 260)
    frame();
    frame();
    expect(root(container)).toHaveAttribute("data-auto-scroll", "pending");
    frame();
    expect(root(container)).toHaveAttribute("data-auto-scroll", "settled");
    // A later render (new progress) keeps the signal.
    rerender(
      <SkillPathView
        course={unitOneCourse}
        nodes={computePathNodes(unitOneCourse, [L[0], L[1]], null)}
        canStartLesson
        onLockedLesson={onLockedLesson}
      />,
    );
    expect(root(container)).toHaveAttribute("data-auto-scroll", "settled");
  });
});

describe("SkillPathView: multiple units and empty state (AC15)", () => {
  it("renders one section per unit and numbers lessons globally", () => {
    setup({ course: twoUnitCourse, completed: ["a1", "a2"] });
    expect(screen.getAllByRole("region")).toHaveLength(2);
    expectNames(controls("Next Steps"), ["Lesson 3: B1, up next. Start", "Lesson 4: B2, locked"]);
    expect(screen.getByText("2 of 2 lessons completed")).toBeInTheDocument();
    expect(screen.getByText("0 of 2 lessons completed")).toBeInTheDocument();
  });

  it("the zigzag continues across units", () => {
    setup({ course: twoUnitCourse });
    const items = within(screen.getByRole("list", { name: "Next Steps" })).getAllByRole("listitem");
    expect(items[0]!.className).toContain("translate-x-20");
    expect(items[1]!.className).toContain("translate-x-14");
  });

  it("a locked toast in unit 2 names the global lesson number", async () => {
    const { user, onLockedLesson } = setup({ course: twoUnitCourse, completed: ["a1", "a2"] });
    await user.click(node(/^Lesson 4:/));
    expect(onLockedLesson).toHaveBeenCalledWith("Finish Lesson 3 to unlock this one.", "b2");
  });

  it("a unit without lesson nodes shows 'New lessons are on the way.' with Lumi idle", () => {
    const course: Course = CourseSchema.parse({
      ...twoUnitCourse,
      units: [
        ...twoUnitCourse.units,
        { id: "unit-3", title: "Coming Soon", lessons: [{ id: "c1", title: "C1" }] },
      ],
    });
    // The manifest requires >= 1 lesson per unit; its nodes can still be empty.
    const nodes = computePathNodes(course, [], null).filter((n) => n.unitId !== "unit-3");
    const { container } = setup({ course, nodes });
    const region = screen.getByRole("region", { name: "Coming Soon" });
    expect(region).toHaveTextContent("New lessons are on the way.");
    expect(within(region).queryByRole("list")).toBeNull();
    expect(region.querySelector('svg[data-pose="idle"]')).not.toBeNull();
    expect(container).not.toHaveTextContent(/of 0 lessons/);
  });

  it("results error fallback: no completed ids gives Lesson 1 available, rest locked (AC14)", () => {
    setup({ completed: [] });
    expect(controls().map((c) => c.dataset.state)).toEqual([
      "available",
      "locked",
      "locked",
      "locked",
      "locked",
    ]);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("SkillPathSkeleton (AC13)", () => {
  it("is a status 'Loading your path' with a header and 5 node skeletons", () => {
    const { container } = render(<SkillPathSkeleton />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading your path");
    expect(container.querySelectorAll("[data-skeleton]")).toHaveLength(1 + SKELETON_NODE_COUNT);
    expect(SKELETON_NODE_COUNT).toBe(5);
  });
});

describe("SkillPathError (AC14)", () => {
  it("shows the message, Lumi ember and a working 'Try again'", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<SkillPathError onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't load the course.");
    expect(container.querySelector('svg[data-pose="ember"]')).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("path copy", () => {
  it("formats unit progress, names and the locked toast", () => {
    expect(pathCopy.unitProgressText(0, 5)).toBe("0 of 5 lessons completed");
    expect(pathCopy.unitProgressText(1, 1)).toBe("1 of 1 lesson completed");
    expect(pathCopy.nodeAccessibleName(3, "At the Café", "in_progress")).toBe(
      "Lesson 3: At the Café, in progress. Continue",
    );
    expect(pathCopy.nodeAccessibleName(1, "Hello!", "completed")).toBe(
      "Lesson 1: Hello!, completed. Start again",
    );
    expect(pathCopy.nodeAccessibleName(2, "Hi", "available")).toBe("Lesson 2: Hi, up next. Start");
    expect(pathCopy.nodeAccessibleName(5, "Around Town", "locked")).toBe(
      "Lesson 5: Around Town, locked",
    );
    expect(pathCopy.lockedToastText(2)).toBe("Finish Lesson 2 to unlock this one.");
    expect(pathCopy.lockedToastText(null)).toBe("Finish the earlier lessons to unlock this one.");
  });
});

describe("SkillPathView: redesign v2 node visuals (GAM-012 AC3, AC4, AC16)", () => {
  const disc = (control: HTMLElement) => within(control).getByTestId("path-node-disc");

  it.each<{ state: string; classes: string[]; icon: string }>([
    { state: "completed", classes: ["bg-primary", "shadow-3d-node", "size-18"], icon: "check" },
    {
      state: "available",
      classes: ["bg-accent", "shadow-3d-node-current", "size-18"],
      icon: "star",
    },
    {
      state: "in_progress",
      classes: ["bg-accent", "shadow-3d-node-current", "size-18"],
      icon: "half-ring",
    },
    {
      // DES-004 4.08: a circle, surface-raised with a 2 px border-muted ring.
      state: "locked",
      classes: [
        "bg-surface-raised",
        "border-2",
        "border-border-muted",
        "shadow-3d-node-locked",
        "size-18",
      ],
      icon: "lock",
    },
  ])("$state: $classes with the $icon icon", ({ state, classes, icon }) => {
    setup({ completed: [L[0]], active: state === "in_progress" ? L[1] : null });
    const control = controls().find((c) => c.getAttribute("data-state") === state)!;
    expect(disc(control)).toHaveClass(...classes);
    expect(disc(control).querySelector(`[data-icon="${icon}"]`)).not.toBeNull();
  });

  it("only the current node has the 'Start · Lesson N' pill, hidden from the name", () => {
    setup({ completed: [L[0], L[1]] });
    const pills = screen.getAllByTestId("path-node-pill");
    expect(pills).toHaveLength(1);
    expect(pills[0]).toHaveTextContent("Start · Lesson 3");
    expect(pills[0]).toHaveAttribute("aria-hidden", "true");
    const current = node("Lesson 3: At the Café, up next. Start");
    expect(current).toContainElement(pills[0]!);
  });

  it("an in-progress node's pill says 'Continue · Lesson N'", () => {
    setup({ completed: [L[0]], active: L[1] });
    expect(screen.getByTestId("path-node-pill")).toHaveTextContent("Continue · Lesson 2");
  });

  it("all done: no current node, no pill", () => {
    setup({ completed: [...L] });
    expect(screen.queryByTestId("path-node-pill")).not.toBeInTheDocument();
  });

  it("unit banner: indigo accent card with a 'Unit N' eyebrow and a display-font title (AC2)", () => {
    setup();
    const heading = screen.getByRole("heading", { level: 2, name: "First Steps" });
    expect(heading).toHaveClass("font-display");
    const banner = heading.parentElement!;
    expect(banner).toHaveClass("bg-primary", "text-on-primary");
    expect(banner).toHaveTextContent(/^Unit 1First Steps/);
  });

  it("out-of-hearts dialog has the heart badge in its title; name unchanged (AC12)", async () => {
    const { user } = setup({ canStartLesson: false });
    await user.click(node(/^Lesson 1:/));
    const dialog = screen.getByRole("dialog", { name: "You're out of hearts" });
    expect(within(dialog).getByTestId("out-of-hearts-badge")).toBeInTheDocument();
  });
});

describe("SkillPathView: return from a lesson (DES-004 4.12)", () => {
  afterEach(() => window.sessionStorage.clear());

  it("the newly unlocked node pops and its pill fades in, once", () => {
    window.sessionStorage.clear();
    const first = setup();
    expect(within(node(/^Lesson 1:/)).getByTestId("path-node-disc")).not.toHaveClass(
      "motion-safe:animate-pop",
    );
    first.unmount();
    // Lesson 1 finished: back on Learn, Lesson 2 is up next.
    setup({ completed: [L[0]] });
    const next = node(/^Lesson 2:/);
    expect(within(next).getByTestId("path-node-disc")).toHaveClass("motion-safe:animate-pop");
    expect(within(next).getByTestId("path-node-pill")).toHaveClass("motion-safe:animate-fade-in");
  });

  it("nothing pops when the up-next lesson is unchanged", () => {
    window.sessionStorage.clear();
    setup().unmount();
    setup();
    expect(within(node(/^Lesson 1:/)).getByTestId("path-node-disc")).not.toHaveClass(
      "motion-safe:animate-pop",
    );
  });
});

describe("SkillPathView: unit banner description (DES-004 4.05)", () => {
  it("clamps the description to two lines and offers 'More' when it overflows", async () => {
    const course: Course = CourseSchema.parse({
      ...unitOneCourse,
      units: [{ ...unitOneCourse.units[0]!, description: "A long description. ".repeat(12) }],
    });
    const scrollHeight = vi
      .spyOn(HTMLElement.prototype, "scrollHeight", "get")
      .mockReturnValue(120);
    const clientHeight = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(44);
    const { user } = setup({ course });
    const text = screen.getByText(/A long description/);
    expect(text).toHaveClass("line-clamp-2", "text-body");
    // DES-004 FU-3: "More" sits at the right of the eyebrow row, inside the banner.
    const more = screen.getByRole("button", { name: "More" });
    expect(more).toHaveClass("absolute", "right-5", "text-caption", "after:-inset-1.5");
    expect(more.closest("[data-path-header]")).toHaveClass("relative");
    await user.click(screen.getByRole("button", { name: "More" }));
    expect(text).not.toHaveClass("line-clamp-2");
    expect(screen.queryByRole("button", { name: "More" })).toBeNull();
    scrollHeight.mockRestore();
    clientHeight.mockRestore();
  });

  it("shows no 'More' when the description fits", () => {
    const course: Course = CourseSchema.parse({
      ...unitOneCourse,
      units: [{ ...unitOneCourse.units[0]!, description: "Short." }],
    });
    setup({ course });
    expect(screen.queryByRole("button", { name: "More" })).toBeNull();
  });
});

describe("SkillPathView: course name in the unit eyebrow (GAM-017, PD-100)", () => {
  it("special course: '<course title> · Unit n'; course part aria-hidden and the only part that truncates", () => {
    const course: Course = { ...twoUnitCourse, title: "telc B1 Exam Prep" };
    setup({ course });
    const eyebrows = screen.getAllByTestId("unit-eyebrow");
    expect(eyebrows).toHaveLength(2);
    eyebrows.forEach((eyebrow, i) => {
      expect(eyebrow).toHaveTextContent(`telc B1 Exam Prep · Unit ${i + 1}`, {
        normalizeWhitespace: true,
      });
      expect(eyebrow).toHaveClass("eyebrow", "text-night-200", "flex", "min-w-0");
      // No "More" on these banners: no reserved space (DES-004 note for GAM-017).
      expect(eyebrow).not.toHaveClass("pe-14");
      const part = within(eyebrow).getByTestId("unit-eyebrow-course");
      expect(part).toHaveAttribute("aria-hidden", "true");
      // 2ch minimum: at 200 % zoom the course part keeps room for its "…" (AC 5).
      expect(part).toHaveClass("truncate", "min-w-[2ch]");
      expect(eyebrow.lastElementChild).toHaveTextContent(`Unit ${i + 1}`);
      expect(eyebrow.lastElementChild).toHaveClass("shrink-0", "whitespace-pre");
    });
    // Same single eyebrow row: the heading name is unchanged.
    expect(screen.getByRole("heading", { level: 2, name: "First Steps" })).toBeInTheDocument();
  });

  it("keeps clear of 'More' (pe-14) when the banner has it", () => {
    const course: Course = CourseSchema.parse({
      ...unitOneCourse,
      title: "telc B1 Exam Prep",
      units: [{ ...unitOneCourse.units[0]!, description: "A long description. ".repeat(12) }],
    });
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(44);
    setup({ course });
    expect(screen.getByRole("button", { name: "More" })).toBeInTheDocument();
    expect(screen.getByTestId("unit-eyebrow")).toHaveClass("pe-14");
  });

  it("general course: exactly 'Unit n' (DES-004)", () => {
    setup({ course: twoUnitCourse });
    expect(screen.queryByTestId("unit-eyebrow")).toBeNull();
    expect(screen.getAllByText(/^Unit [12]$/)).toHaveLength(2);
  });
});
