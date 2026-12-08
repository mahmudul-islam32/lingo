import { useId } from "react";
import { Card, CheckIcon, Skeleton, VisuallyHidden, cn } from "@/components/ui";
import { chartMax, dayXpLabel, type WeekDayXp } from "./weekly-xp";

export const WEEKLY_XP_TITLE = "XP this week";
export const WEEKLY_XP_EMPTY = "No XP yet this week. Start a lesson to fill your chart.";
export const WEEKLY_XP_ERROR = "Couldn't load this week's XP.";

export function goalLabel(goalXp: number): string {
  return `Goal ${goalXp} XP / day`;
}

export type WeeklyXpChartProps =
  | { status: "loading"; days?: undefined; goalXp: number; className?: string }
  | { status: "error"; days?: undefined; goalXp: number; className?: string }
  | { status: "success"; days: readonly WeekDayXp[]; goalXp: number; className?: string };

/** Height of the bar area in px (DES-007: bars at most 120 px). */
export const CHART_HEIGHT = 120;
/** Height of the `track` stub that marks a day without XP (DES-007). */
export const EMPTY_STUB_HEIGHT = 6;
/** Smallest bar for a day with some XP, so 1 XP is still visibly more than a stub. */
const MIN_BAR_HEIGHT = 10;

/** Bar height in px for a day's XP on a chart whose top is `max` XP. */
export function barHeight(xp: number, max: number): number {
  if (xp <= 0) return EMPTY_STUB_HEIGHT;
  return Math.max(MIN_BAR_HEIGHT, Math.round((xp / max) * CHART_HEIGHT));
}

/**
 * "XP this week" (design v2 screen 8, PLT-026 AC 12–13; v3 DES-007): 7 bars Mon–Sun,
 * 24 px wide. A day without XP is a 6 px `track` stub at the baseline (no full-height
 * ghost track), a day with XP an indigo bar, a day that met the goal also gets a small
 * check above it. Today is marked on the axis (bold label and a dot), not by colour; the
 * dashed goal line sits at its real height with an inline "20 XP" label. The bars are
 * decorative; a visually hidden table lists each day's XP for screen readers. Errors and
 * loading never hide the rest of the Profile.
 */
export function WeeklyXpChart({ status, days, goalXp, className }: WeeklyXpChartProps) {
  const titleId = useId();
  const max = days ? chartMax(days, goalXp) : 1;
  const goalHeight = Math.round(Math.min(1, goalXp / max) * CHART_HEIGHT);
  const empty = status === "success" && days.every((d) => d.xp === 0);

  return (
    <Card
      as="section"
      aria-labelledby={titleId}
      className={cn("flex flex-col gap-3", className)}
      data-testid="weekly-xp"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={titleId} className="text-body-lg font-bold text-fg">
          {WEEKLY_XP_TITLE}
        </h2>
        <span className="text-caption text-fg-muted" data-testid="weekly-xp-goal">
          {goalLabel(goalXp)}
        </span>
      </div>

      {status === "loading" && (
        <div role="status" className="flex flex-col gap-2">
          <VisuallyHidden>Loading this week&apos;s XP</VisuallyHidden>
          <Skeleton shape="rect" className="h-[9.5rem] rounded-control" />
        </div>
      )}

      {status === "error" && (
        <p role="alert" className="text-fg-muted">
          {WEEKLY_XP_ERROR}
        </p>
      )}

      {status === "success" && (
        <>
          <div aria-hidden="true" className="relative pt-5" data-testid="weekly-xp-bars">
            <div className="relative" style={{ height: CHART_HEIGHT }}>
              <div
                data-testid="weekly-xp-goal-line"
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border-strong"
                style={{ bottom: goalHeight }}
              >
                <span className="absolute right-0 bottom-0.5 text-caption text-fg-muted">
                  {goalXp} XP
                </span>
              </div>
              <div className="absolute inset-y-0 right-11 left-0 flex items-end justify-between">
                {days.map((day) => {
                  const met = day.xp >= goalXp && day.xp > 0;
                  return (
                    <div
                      key={day.date}
                      data-testid="weekly-xp-bar"
                      data-today={day.isToday ? "" : undefined}
                      data-xp={day.xp}
                      data-goal-met={met ? "" : undefined}
                      title={dayXpLabel(day)}
                      className="relative flex w-6 flex-col items-center justify-end"
                    >
                      {met && (
                        <CheckIcon
                          size={14}
                          strokeWidth={3}
                          className="absolute -top-4.5 text-primary"
                          data-testid="weekly-xp-check"
                        />
                      )}
                      <div
                        data-testid={day.xp > 0 ? "weekly-xp-fill" : "weekly-xp-stub"}
                        className={cn(
                          "w-full",
                          day.xp > 0 ? "rounded-t-chip bg-primary" : "rounded-full bg-track",
                        )}
                        style={{ height: barHeight(day.xp, max) }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-1.5 mr-11 flex justify-between">
              {days.map((day) => (
                <span
                  key={day.date}
                  data-today={day.isToday ? "" : undefined}
                  className={cn(
                    "flex w-6 flex-col items-center gap-0.5 text-caption",
                    day.isToday ? "font-bold text-fg" : "text-fg-muted",
                  )}
                >
                  {day.initial}
                  {day.isToday && <span className="size-1 rounded-full bg-fg" />}
                </span>
              ))}
            </div>
          </div>
          {/* DES-009: a table ignores `width: 1px`, so sr-only goes on a wrapper (no overflow at 200 % zoom). */}
          <div className="sr-only">
            <table>
              <caption>
                {WEEKLY_XP_TITLE}, {goalLabel(goalXp)}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">XP</th>
                </tr>
              </thead>
              <tbody>
                {days.map((day) => (
                  <tr key={day.date}>
                    <th scope="row">
                      {day.name}
                      {day.isToday ? " (today)" : ""}
                    </th>
                    <td>{day.xp} XP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {empty && <p className="text-body text-fg-muted">{WEEKLY_XP_EMPTY}</p>}
        </>
      )}
    </Card>
  );
}
