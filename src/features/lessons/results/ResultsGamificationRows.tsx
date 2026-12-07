"use client";

import { useId } from "react";
import type { GoalPlanStatus } from "@/contracts";
import { CheckIcon, FlameIcon, ProgressBar, VisuallyHidden, cn } from "@/components/ui";
import { goalDateRowView } from "./goal-date-row";
import type { GoalRowView, LessonImpact, StreakRowView } from "./lesson-impact";

/** Visible banner title, "4-day streak!" (design v2 screen 6). Screen readers get the row text. */
export function streakTitle(days: number): string {
  return `${days}-day streak!`;
}

/**
 * DES-003 3.18: the streak, daily-goal and goal-date rows form ONE white card (they stay
 * separate `<li>`s of the "Lesson stats" list, AC 9): the first row opens the card 20 px
 * (12 px on short screens) under the stat tiles, the following rows sit under a 1 px
 * divider inset 16 px, and the last row closes it with the 3D edge.
 */
const CARD_ROW =
  "col-span-full min-w-0 border-x-2 border-border bg-surface text-left " +
  "last:rounded-b-card last:border-b-2 last:shadow-3d-card";
const CARD_FIRST = "mt-3 rounded-t-card border-t-2 [@media(min-height:740px)]:mt-5";
const DIVIDER = "mx-4 h-px bg-border";
/** Rows after the first overlap it by 1 px so the side borders never show a seam. */
const CARD_NEXT = "-mt-px";

/**
 * Streak row (DES-003): flame, "<n>-day streak!" and the existing row line ("Streak
 * extended!" / "Streak started!"). Screen readers read the same text as before ("Streak
 * extended! 2 days"): the big title is a visual restatement.
 */
function StreakRow({ row }: { row: StreakRowView }) {
  const celebrate = row.event !== null;
  const unavailable = row.days === null;
  return (
    <li
      data-celebrate={celebrate ? "true" : "false"}
      data-testid="streak-row"
      className={cn(CARD_ROW, CARD_FIRST, "flex items-center gap-3 px-4 py-3.5")}
    >
      <FlameIcon
        size={28}
        className={cn("shrink-0", unavailable ? "text-fg-subtle" : "text-accent")}
      />
      <div className="flex min-w-0 flex-col">
        {row.days !== null && (
          <span aria-hidden="true" className="text-body-lg font-bold text-fg">
            {streakTitle(row.days)}
          </span>
        )}
        <span
          className={cn(
            "text-body",
            unavailable ? "font-bold text-fg" : "text-fg-muted",
            // "Streak" alone repeats the title, so it is only read, not shown.
            !celebrate && !unavailable && "sr-only",
          )}
        >
          {row.label}
        </span>
        {unavailable && (
          <span aria-hidden="true" className="text-body text-fg-muted">
            {row.value}
          </span>
        )}
        <VisuallyHidden>{row.srValue}</VisuallyHidden>
      </div>
    </li>
  );
}

/**
 * Daily-goal bar look: the XP gold fill (`xp-gold`, #F5B400) instead of the shared `xp`
 * tone (dark gold), 8 px, no outline (DES-003 3.18; FIX-010 had a 2 px `xp` edge). Gold
 * on the track is under 3:1, so the bar is decorative support only: the same value is
 * always given as text right above it ("15 / 20 XP", WCAG 1.4.11 does not apply to a
 * graphic whose information is also in adjacent text); see `goal-bar.test.ts`. Styled
 * from here through a child selector so the shared `ProgressBar` stays unchanged.
 */
export const GOAL_BAR_FILL_CLASS = "[&>div]:bg-xp-gold";

function GoalRow({ row }: { row: GoalRowView }) {
  const labelId = useId();
  const showCheck = row.reached && !row.newlyReached;
  return (
    <li
      data-celebrate={row.newlyReached ? "true" : "false"}
      className={cn(CARD_ROW, CARD_NEXT, "flex flex-col")}
    >
      <div aria-hidden="true" className={DIVIDER} />
      <div className="flex flex-col gap-2 px-4 pt-3 pb-4">
        <div className="flex items-center justify-between gap-2">
          <span id={labelId} className="text-body font-semibold text-fg">
            {row.label}
          </span>
          <span className="inline-flex items-center gap-1 text-body font-bold text-xp tabular-nums">
            {showCheck && (
              <span className="text-success" data-testid="goal-check">
                <CheckIcon size={18} />
              </span>
            )}
            <span aria-hidden="true">{row.value}</span>
            <VisuallyHidden>
              {row.srValue}
              {showCheck ? ", reached" : ""}
            </VisuallyHidden>
          </span>
        </div>
        <ProgressBar
          value={row.goal.earnedXp}
          max={row.goal.goalXp}
          labelledBy={labelId}
          valueText={row.srValue}
          size="sm"
          tone="xp"
          className={GOAL_BAR_FILL_CLASS}
        />
      </div>
    </li>
  );
}

/**
 * LES-022 goal-date row, in the daily-goal row's card style: label left, value right,
 * and (like the daily-goal row) a check icon only once reached. No leading icon, so
 * "Goal: B1 by 30 Sept 2027 · 130 lessons left" stays on one line at 375 px; longer
 * text wraps, never truncates. One line of text for screen readers in DOM order, no focus stop; the icons are
 * decorative (`aria-hidden` by default), the meaning is in the text. Static: it appears
 * with the other rows, so there is nothing to reduce under `prefers-reduced-motion`.
 */
function GoalDateRow({ status }: { status: GoalPlanStatus | null | undefined }) {
  const view = goalDateRowView(status);
  if (!view) return null;
  return (
    <li
      data-testid="goal-date-row"
      data-status={status?.status}
      className={cn(CARD_ROW, CARD_NEXT, "flex flex-col")}
    >
      <div aria-hidden="true" className={DIVIDER} />
      <div className="flex min-w-0 items-center gap-2 px-4 pt-2.5 pb-3">
        {view.kind === "reached" ? (
          <>
            <CheckIcon size={18} className="shrink-0 text-success" data-testid="goal-date-check" />
            <span className="min-w-0 text-body font-bold break-words text-success-fg">
              {view.text}
            </span>
          </>
        ) : (
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2">
            <span className="text-body font-semibold break-words text-fg-muted">{view.label}</span>{" "}
            <span className="text-body font-bold whitespace-nowrap text-fg tabular-nums">
              {view.value}
            </span>
          </span>
        )}
      </div>
    </li>
  );
}

/** True when `goalPlan` gives a goal-date row (criterion 4: not for `date-passed`). */
export function hasGoalDateRow(goalPlan: GoalPlanStatus | null | undefined): boolean {
  return goalDateRowView(goalPlan) !== null;
}

/**
 * The Streak and Daily goal rows (LES-010), then the goal-date row (LES-022) when a
 * `goalPlan` status is given. `<li>`s rendered inside the results screen's "Lesson stats"
 * list, so they are read with the other stats (AC 9) and revealed together.
 */
export function ResultsGamificationRows({
  impact,
  goalPlan,
}: {
  impact: LessonImpact;
  goalPlan?: GoalPlanStatus | null | undefined;
}) {
  return (
    <>
      <StreakRow row={impact.streak} />
      <GoalRow row={impact.goal} />
      <GoalDateRow status={goalPlan} />
    </>
  );
}
