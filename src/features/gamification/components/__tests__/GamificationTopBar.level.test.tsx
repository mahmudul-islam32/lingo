import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Course } from "@/contracts";
import { queryKeys } from "@/lib/query";
import { createTestQueryClient, renderWithQueryClient } from "@/lib/query/testing";
import { createFullHearts } from "../../rules/hearts";
import { LEVEL_PICKER_EVENT, currentLevelSummary, levelChipName } from "../../rules/current-level";
import { GamificationTopBar } from "../GamificationTopBar";

/** DES-004 4.01–4.04: level chip in row 2, stats group, scrolled rule. */
const COURSE_ID = "en-de";

function lessons(prefix: string, n: number) {
  return Array.from({ length: n }, (_, i) => ({ id: `${prefix}-l${i + 1}`, title: `L${i + 1}` }));
}

const course = {
  id: COURSE_ID,
  levels: [
    { level: "A1", title: "Beginner" },
    { level: "A2", title: "Elementary" },
    { level: "B1", title: "Intermediate" },
  ],
  units: [
    { id: "a1-u1", title: "U1", level: "A1", lessons: lessons("a1u1", 3) },
    { id: "a1-u2", title: "U2", level: "A1", lessons: lessons("a1u2", 2) },
    { id: "a2-u1", title: "U3", level: "A2", lessons: lessons("a2u1", 4) },
    { id: "b1-u1", title: "U4", level: "B1", lessons: [] },
  ],
} as unknown as Course;

afterEach(() => vi.restoreAllMocks());

describe("currentLevelSummary (DES-004 4.03)", () => {
  it("is the level of the up-next lesson with its completed / total counts", () => {
    expect(currentLevelSummary(course, [])).toEqual({ level: "A1", completed: 0, total: 5 });
    expect(currentLevelSummary(course, ["a1u1-l1", "a1u1-l2"])).toEqual({
      level: "A1",
      completed: 2,
      total: 5,
    });
  });

  it("moves on once a level is done, and honours the start level", () => {
    const a1 = [...lessons("a1u1", 3), ...lessons("a1u2", 2)].map((l) => l.id);
    expect(currentLevelSummary(course, a1)).toEqual({ level: "A2", completed: 0, total: 4 });
    expect(currentLevelSummary(course, [], "A2")).toEqual({ level: "A2", completed: 0, total: 4 });
  });

  it("stays on the last level with lessons when everything is done; null without levels", () => {
    const all = course.units.flatMap((u) => u.lessons.map((l) => l.id));
    expect(currentLevelSummary(course, all)).toEqual({ level: "A2", completed: 4, total: 4 });
    expect(currentLevelSummary({ ...course, levels: undefined }, [])).toBeNull();
  });
});

function renderBar() {
  const client = createTestQueryClient();
  client.setQueryData(queryKeys.progress(COURSE_ID), []);
  client.setQueryData(queryKeys.hearts(), createFullHearts(new Date()));
  client.setQueryData(queryKeys.settings(), null);
  client.setQueryData(queryKeys.content(COURSE_ID), course);
  return renderWithQueryClient(<GamificationTopBar courseId={COURSE_ID} timeZone="UTC" />, {
    client,
  });
}

describe("GamificationTopBar v3 (DES-004)", () => {
  it("row 1: course chip, then streak / XP / hearts in a 16 px group with 17 px numbers", () => {
    renderBar();
    const list = within(screen.getByRole("region", { name: "Your progress" })).getByRole("list");
    // DES-004 4.01: wraps instead of overlapping at 200 % zoom (WCAG 1.4.10).
    expect(list).toHaveClass("min-h-14", "flex-wrap", "gap-x-4", "px-4");
    for (const item of within(list).getAllByRole("listitem")) expect(item).toHaveClass("shrink-0");
    const [chip, streak, xp] = within(list).getAllByRole("listitem");
    expect(chip).toHaveClass("me-auto");
    expect(within(chip!).getByRole("img", { name: "Course: German" })).toHaveClass("size-9");
    // 4.02: a zero streak is the outline flame in fg-muted.
    const flame = streak!.querySelector("svg")!;
    expect(flame).toHaveAttribute("data-lit", "false");
    expect(flame).toHaveClass("text-fg-muted");
    expect(within(xp!).getByRole("img", { name: "Total XP: 0" }).firstElementChild).toHaveClass(
      "text-xp-gold",
    );
  });

  it("row 2: the level chip names the level and asks the path for the level picker", () => {
    renderBar();
    const chip = screen.getByRole("button", {
      name: levelChipName({ level: "A1", completed: 0, total: 5 }),
    });
    expect(chip).toHaveAccessibleName("Level A1 · 0 / 5 lessons. Change level");
    expect(chip).toHaveAttribute("aria-haspopup", "dialog");
    expect(chip).toHaveTextContent("A1 · 0 / 5");
    expect(chip).toHaveClass("min-h-8", "bg-primary-tint", "text-primary-fg", "text-caption");
    const listener = vi.fn();
    window.addEventListener(LEVEL_PICKER_EVENT, listener);
    fireEvent.click(chip);
    window.removeEventListener(LEVEL_PICKER_EVENT, listener);
    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0]![0] as CustomEvent;
    expect(event.detail).toEqual({ courseId: COURSE_ID, trigger: chip });
  });

  it("4.04: 1 px bottom rule (a shadow, no height) only once the page has scrolled", () => {
    renderBar();
    const region = screen.getByRole("region", { name: "Your progress" });
    const rule = "shadow-[0_1px_0_var(--color-border)]";
    expect(region).not.toHaveClass(rule);
    expect(region.className).not.toMatch(/(^|\s)border-b(\s|$)/);
    Object.defineProperty(window, "scrollY", { value: 120, configurable: true });
    fireEvent.scroll(window);
    expect(region).toHaveClass(rule);
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    fireEvent.scroll(window);
    expect(region).not.toHaveClass(rule);
  });

  it("4.11: rows are exactly 56 + 40 px; the chips keep a 44 px hit area without padding", () => {
    renderBar();
    const region = screen.getByRole("region", { name: "Your progress" });
    expect(within(region).getByRole("list")).toHaveClass("min-h-14");
    const chip = screen.getByTestId("level-chip");
    expect(chip.parentElement).not.toHaveClass("py-1.5");
    expect(chip.parentElement!.parentElement).toHaveClass("min-h-10", "pb-1");
    expect(chip).toHaveClass("min-h-8", "after:-inset-y-1.5");
  });
});

describe("course chip name (GAM-017, PD-100)", () => {
  function renderFor(courseId: string, course?: unknown) {
    const client = createTestQueryClient();
    client.setQueryData(queryKeys.progress(courseId), []);
    client.setQueryData(queryKeys.hearts(), createFullHearts(new Date()));
    client.setQueryData(queryKeys.settings(), null);
    if (course) client.setQueryData(queryKeys.content(courseId), course);
    return renderWithQueryClient(<GamificationTopBar courseId={courseId} timeZone="UTC" />, {
      client,
    });
  }

  it("special course: named by the course title; 'DE', size and tone unchanged", () => {
    renderFor("telc-b1-en-de", {
      ...course,
      id: "telc-b1-en-de",
      title: "telc B1 Exam Prep",
      learningLanguage: "de",
    });
    const chip = screen.getByRole("img", { name: "Course: telc B1 Exam Prep" });
    expect(chip).toHaveTextContent(/^DE$/);
    expect(chip).toHaveClass("size-9", "bg-pink-soft", "text-pink-fg");
  });

  it("general course keeps 'Course: German'", () => {
    renderFor(COURSE_ID, { ...course, title: "German", learningLanguage: "de" });
    expect(screen.getByRole("img", { name: "Course: German" })).toBeInTheDocument();
  });

  it("before the course is loaded: the language fallback, then the title from the same query", async () => {
    renderFor("einbuergerung-en-de");
    // First paint: no course data yet, the chip still renders (GAM-012 AC1).
    expect(screen.getByRole("img", { name: "Course: German" })).toHaveTextContent("DE");
    expect(
      await screen.findByRole("img", { name: "Course: Einbürgerungstest" }),
    ).toBeInTheDocument();
  });
});
