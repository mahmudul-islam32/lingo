import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { LessonResult } from "@/contracts";
import { weeklyXpByDay } from "../weekly-xp/weekly-xp";
import {
  barHeight,
  CHART_HEIGHT,
  EMPTY_STUB_HEIGHT,
  WEEKLY_XP_EMPTY,
  WEEKLY_XP_ERROR,
  WeeklyXpChart,
} from "../weekly-xp/WeeklyXpChart";

const result = (localDate: string, xpEarned: number): LessonResult =>
  ({ localDate, xpEarned }) as LessonResult;

const TODAY = "2026-11-19"; // Thursday

describe("WeeklyXpChart (PLT-026 AC 12–13, DES-007)", () => {
  it("draws 7 bars Mon–Sun: indigo bars for XP, 6 px track stubs for empty days, a check when the goal is met", () => {
    const days = weeklyXpByDay([result("2026-11-16", 10), result(TODAY, 40)], TODAY);
    render(<WeeklyXpChart status="success" days={days} goalXp={20} />);
    const bars = screen.getAllByTestId("weekly-xp-bar");
    expect(bars).toHaveLength(7);
    expect(bars.map((b) => b.dataset.xp)).toEqual(["10", "0", "0", "40", "0", "0", "0"]);
    // Empty days: a 6 px stub at the baseline, no full-height ghost track.
    const stub = within(bars[1]!).getByTestId("weekly-xp-stub");
    expect(stub.className).toContain("bg-track");
    expect(stub.style.height).toBe(`${EMPTY_STUB_HEIGHT}px`);
    expect(within(bars[1]!).queryByTestId("weekly-xp-fill")).toBeNull();
    expect(bars[1]!.className).not.toContain("bg-surface-raised");
    // Today is indigo like every day (coral means streak); it is the tallest (40 of 40).
    const today = bars[3]!;
    expect(today).toHaveAttribute("data-today");
    const todayFill = within(today).getByTestId("weekly-xp-fill");
    expect(todayFill.className).toContain("bg-primary");
    expect(todayFill.className).not.toContain("bg-accent");
    expect(todayFill.style.height).toBe(`${CHART_HEIGHT}px`);
    const monday = within(bars[0]!).getByTestId("weekly-xp-fill");
    expect(monday.style.height).toBe(`${CHART_HEIGHT / 4}px`);
    // Goal met (40 ≥ 20) gets a check; 10 < 20 does not.
    expect(today).toHaveAttribute("data-goal-met");
    expect(within(today).getByTestId("weekly-xp-check")).toBeInTheDocument();
    expect(within(bars[0]!).queryByTestId("weekly-xp-check")).toBeNull();
    expect(screen.queryByText(WEEKLY_XP_EMPTY)).not.toBeInTheDocument();
  });

  it("marks today on the axis with a bold label, not coral", () => {
    render(<WeeklyXpChart status="success" days={weeklyXpByDay([], TODAY)} goalXp={20} />);
    const labels = screen.getByTestId("weekly-xp-bars").querySelectorAll("span[data-today]");
    expect(labels).toHaveLength(1);
    expect(labels[0]!.className).toContain("font-bold");
    expect(labels[0]!.className).toContain("text-fg");
    expect(labels[0]!.className).not.toMatch(/accent/);
  });

  it('shows the dashed goal line at its real height with "20 XP" and "Goal <n> XP / day"', () => {
    const days = weeklyXpByDay([result(TODAY, 40)], TODAY);
    render(<WeeklyXpChart status="success" days={days} goalXp={20} />);
    expect(screen.getByTestId("weekly-xp-goal")).toHaveTextContent("Goal 20 XP / day");
    const line = screen.getByTestId("weekly-xp-goal-line");
    expect(line.className).toContain("border-dashed");
    expect(line.className).toContain("border-border-strong");
    expect(line.style.bottom).toBe(`${CHART_HEIGHT / 2}px`);
    expect(line).toHaveTextContent("20 XP");
  });

  it("bar heights: stub for 0, at least 10 px for a little XP, full height at the max", () => {
    expect(barHeight(0, 20)).toBe(EMPTY_STUB_HEIGHT);
    expect(barHeight(1, 100)).toBe(10);
    expect(barHeight(50, 50)).toBe(CHART_HEIGHT);
  });

  it("has a text alternative listing each day's XP; the bars are hidden from AT", () => {
    const days = weeklyXpByDay([result("2026-11-18", 40)], TODAY);
    render(<WeeklyXpChart status="success" days={days} goalXp={30} />);
    expect(screen.getByRole("region", { name: "XP this week" })).toBeInTheDocument();
    expect(screen.getByTestId("weekly-xp-bars")).toHaveAttribute("aria-hidden", "true");
    const table = screen.getByRole("table", { name: /XP this week, Goal 30 XP \/ day/ });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((r) => r.textContent)).toEqual([
      "Monday0 XP",
      "Tuesday0 XP",
      "Wednesday40 XP",
      "Thursday (today)0 XP",
      "Friday0 XP",
      "Saturday0 XP",
      "Sunday0 XP",
    ]);
    expect(within(rows[2]!).getByRole("rowheader", { name: "Wednesday" })).toBeInTheDocument();
  });

  it("with no XP this week shows empty bars and the empty message (not hidden)", () => {
    render(<WeeklyXpChart status="success" days={weeklyXpByDay([], TODAY)} goalXp={10} />);
    expect(screen.getAllByTestId("weekly-xp-bar")).toHaveLength(7);
    expect(screen.queryAllByTestId("weekly-xp-fill")).toHaveLength(0);
    expect(screen.getAllByTestId("weekly-xp-stub")).toHaveLength(7);
    expect(screen.getByText(WEEKLY_XP_EMPTY)).toBeVisible();
    expect(screen.getByTestId("weekly-xp-goal-line").style.bottom).toBe(`${CHART_HEIGHT}px`);
  });

  it("shows a skeleton while loading and a message on error", () => {
    const { rerender } = render(<WeeklyXpChart status="loading" goalXp={20} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading this week's XP");
    rerender(<WeeklyXpChart status="error" goalXp={20} />);
    expect(screen.getByRole("alert")).toHaveTextContent(WEEKLY_XP_ERROR);
    expect(screen.queryAllByTestId("weekly-xp-bar")).toHaveLength(0);
  });
});
