import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Course } from "@/contracts";
import { queryKeys } from "@/lib/query";
import { createTestQueryClient, renderWithQueryClient } from "@/lib/query/testing";
import { createFullHearts } from "../../rules/hearts";
import { GamificationTopBar } from "../GamificationTopBar";
import { MiniGoalRing } from "../DailyGoalRing";
import { todayButtonName } from "../TodayPopover";
import { render } from "@testing-library/react";

/** DES-004 FU-2 and PD-098: the top bar's Today button and popover. */
const WITH_LEVELS = "en-de";
const NO_LEVELS = "en-es";

const levelledCourse = {
  id: WITH_LEVELS,
  levels: [{ level: "A1", title: "A1 · Beginner" }],
  units: [{ id: "u1", title: "U1", level: "A1", lessons: [{ id: "l1", title: "L1" }] }],
} as unknown as Course;
const flatCourse = {
  id: NO_LEVELS,
  units: [{ id: "u1", title: "U1", lessons: [{ id: "l1", title: "L1" }] }],
} as unknown as Course;

function renderBar(courseId = WITH_LEVELS, today?: React.ReactNode) {
  const client = createTestQueryClient();
  client.setQueryData(queryKeys.progress(courseId), []);
  client.setQueryData(queryKeys.hearts(), createFullHearts(new Date()));
  client.setQueryData(queryKeys.settings(), null);
  client.setQueryData(
    queryKeys.content(courseId),
    courseId === WITH_LEVELS ? levelledCourse : flatCourse,
  );
  return renderWithQueryClient(
    <>
      <GamificationTopBar courseId={courseId} timeZone="UTC" today={today} />
      <p>Outside</p>
    </>,
    { client },
  );
}

const todayButton = () => screen.getByTestId("today-button");

describe("Today button (DES-004 FU-2, PD-098)", () => {
  it("shows a mini ring and '0 / 20 XP'; its name contains the visible text", () => {
    renderBar();
    const button = todayButton();
    expect(button).toHaveAccessibleName("Daily goal 0 / 20 XP. Open Today");
    expect(button).toHaveTextContent("0 / 20 XP");
    expect(button).toHaveAttribute("aria-haspopup", "dialog");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveClass("min-h-8", "text-caption", "after:-inset-y-1.5");
    expect(within(button).getByTestId("mini-goal-ring")).toHaveAttribute("width", "20");
    // Never opens by itself.
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("courses without levels: no level chip, but the Today button", () => {
    renderBar(NO_LEVELS);
    expect(screen.queryByTestId("level-chip")).toBeNull();
    expect(todayButton()).toBeInTheDocument();
  });

  it("opens 'Today' with the streak message, the daily goal ring and the slot, in order", async () => {
    const user = userEvent.setup();
    renderBar(WITH_LEVELS, <a href="/profile">Set a goal date</a>);
    await user.click(todayButton());
    const dialog = screen.getByRole("dialog", { name: "Today" });
    expect(todayButton()).toHaveAttribute("aria-expanded", "true");
    const streak = within(dialog).getByTestId("streak-lumi");
    const ring = within(dialog).getByRole("progressbar");
    const slot = within(dialog).getByRole("link", { name: "Set a goal date" });
    expect(streak.compareDocumentPosition(ring) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(ring.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // DES-004 note 1: the dialog itself takes focus (its heading shows at 200 % zoom);
    // Tab moves to the first control and stays inside; Escape returns to the button.
    expect(dialog).toHaveFocus();
    await user.tab();
    expect(slot).toHaveFocus();
    await user.tab();
    expect(slot).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(todayButton()).toHaveFocus();
  });

  it("without a control inside, the dialog itself takes focus", async () => {
    const user = userEvent.setup();
    renderBar(NO_LEVELS);
    await user.click(todayButton());
    expect(screen.getByRole("dialog", { name: "Today" })).toHaveFocus();
  });

  it("a tap outside closes it and returns focus to the button", async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(todayButton());
    await user.click(screen.getByText("Outside"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(todayButton()).toHaveFocus();
  });

  it("name helper and the reached ring", () => {
    expect(todayButtonName({ earnedXp: 25, goalXp: 20 })).toBe("Daily goal 25 / 20 XP. Open Today");
    const { container } = render(<MiniGoalRing goal={{ earnedXp: 25, goalXp: 20 }} />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("data-reached", "true");
    expect(svg.querySelectorAll("circle")[1]).toHaveClass("stroke-success");
    fireEvent.click(svg); // decorative: nothing happens
  });
});
