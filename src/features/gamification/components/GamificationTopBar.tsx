"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Slug } from "@/contracts";
import { BoltIcon, cn, Skeleton, VisuallyHidden } from "@/components/ui";
import { useCourse } from "@/lib/content";
import { settingsQuery } from "../data/queries";
import { useHearts } from "../hooks/use-hearts";
import { useStreak } from "../hooks/use-streak";
import { useUserProgress, type UseProgressOptions } from "../hooks/use-user-progress";
import { courseChip } from "../rules/course-chip";
import {
  LEVEL_PICKER_EVENT,
  currentLevelSummary,
  levelChipName,
  levelChipText,
  type CurrentLevelSummary,
  type LevelPickerEventDetail,
} from "../rules/current-level";
import { STREAK_UNAVAILABLE_LABEL, streakAccessibleName } from "../rules/streak-message";
import { HeartsDialog } from "./HeartsDialog";
import { HeartsMeter } from "./HeartsMeter";
import { StreakFlameIcon } from "./StreakFlameIcon";
import { TodayButton } from "./TodayPopover";

export const XP_UNAVAILABLE_LABEL = "XP unavailable";
export const TOP_BAR_LABEL = "Your progress";
export const TOP_BAR_LOADING_TEXT = "Loading your progress";

export interface GamificationTopBarProps extends UseProgressOptions {
  courseId: Slug;
  /** Positioning from the page, e.g. `"sticky top-0 z-10"` (PLT-009). */
  className?: string;
  /**
   * Extra content of the Today popover after the daily goal ring (DES-004 FU-2, PD-098),
   * e.g. the page's `GoalPlanCard` (only on courses with levels).
   */
  today?: ReactNode;
}

/** Every item has the same fixed height, so loading → loaded never shifts layout (AC10). */
const ITEM = "flex h-11 shrink-0 items-center justify-center";
/** DES-004 4.01: icon 20 px + a 17 px rounded bold number. */
const STAT = "inline-flex items-center gap-1 text-body-lg font-bold leading-none tabular-nums";
/** Skeleton widths of the three stats. */
const WIDTH = { streak: "w-10", xp: "w-12", hearts: "w-10" } as const;

/** Course chip (GAM-012 AC1; DES-004: 36 × 36 pink chip). Shows while the stats load too. */
function CourseChipItem({ courseId }: { courseId: Slug }) {
  // GAM-017: named by the course title; the same cached `["content", courseId]` query the
  // path and the level chip use (no extra request). Falls back to the language meanwhile.
  const course = useCourse(courseId);
  const chip = courseChip(courseId, course.data);
  return (
    <li className={cn(ITEM, "me-auto")} data-testid="top-bar-course">
      <span
        role="img"
        aria-label={chip.label}
        className="inline-flex size-9 items-center justify-center rounded-chip bg-pink-soft text-label text-pink-fg"
      >
        <span aria-hidden="true">{chip.code}</span>
      </span>
    </li>
  );
}

/** Bottom rule only once the page has scrolled (DES-004 4.04). */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return scrolled;
}

function Bar({
  className,
  children,
  row2,
  after,
}: {
  className?: string;
  children: ReactNode;
  row2?: ReactNode;
  after?: ReactNode;
}) {
  const scrolled = useScrolled();
  return (
    <section
      aria-label={TOP_BAR_LABEL}
      data-scrolled={scrolled ? "true" : "false"}
      className={cn(
        // The 1 px rule is a shadow so it takes no space: the bar is exactly 56 + 40 px.
        "bg-canvas",
        scrolled && "shadow-[0_1px_0_var(--color-border)]",
        className,
      )}
    >
      <ul className="flex min-h-14 flex-wrap items-center gap-x-4 px-4">{children}</ul>
      {row2 && (
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 px-4 pb-1">
          {row2}
        </div>
      )}
      {after}
    </section>
  );
}

function Unavailable({ label, className }: { label: string; className?: string }) {
  return (
    <span role="img" aria-label={label} className={cn(ITEM, "font-bold text-fg-muted", className)}>
      <span aria-hidden="true">–</span>
    </span>
  );
}

/**
 * Level chip (DES-004 4.03): "A1 · 0 / 60" with a chevron, in row 2. It replaces the level
 * card above the path: a button that asks the skill path to open its level picker
 * (`LEVEL_PICKER_EVENT`). Hidden for courses without levels.
 */
function LevelChip({ courseId, summary }: { courseId: Slug; summary: CurrentLevelSummary }) {
  return (
    <span className="inline-flex">
      <button
        type="button"
        aria-haspopup="dialog"
        // WCAG 2.5.3: the name contains the visible "A1 · 0 / 60".
        aria-label={levelChipName(summary)}
        data-testid="level-chip"
        onClick={(event) => {
          const detail: LevelPickerEventDetail = { courseId, trigger: event.currentTarget };
          window.dispatchEvent(new CustomEvent(LEVEL_PICKER_EVENT, { detail }));
        }}
        className={cn(
          "inline-flex min-h-8 items-center gap-1 rounded-chip bg-primary-tint px-3",
          "text-caption font-bold text-primary-fg tabular-nums",
          "hover:bg-primary-soft focus-visible:focus-ring",
          // 44 px hit area around the 32 px chip.
          "relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-['']",
        )}
      >
        <span aria-hidden="true">{levelChipText(summary)}</span>
        <ChevronDownIcon />
      </button>
    </span>
  );
}

function ChevronDownIcon() {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/** The chip's level and counts from the course, the results and the start level. */
function useLevelSummary(courseId: Slug, completed: readonly Slug[] | null) {
  const course = useCourse(courseId);
  const settings = useQuery(settingsQuery());
  return useMemo(
    () =>
      course.data && completed
        ? currentLevelSummary(course.data, completed, settings.data?.startLevel ?? null)
        : null,
    [course.data, completed, settings.data?.startLevel],
  );
}

/**
 * Learn top bar (GAM-007, GAM-012; v3 DES-004): row 1 = the course chip left and streak,
 * XP and hearts right in a 16 px-gap group; row 2 = the level chip (courses with levels)
 * and the Today button that opens streak, daily goal and the `today` slot (FU-2).
 * No heading of its own; a labelled `<section>` with a list (AC9). Hearts open the
 * "Hearts" dialog (AC6). Values follow the GAM-003/GAM-005 queries, so a finished lesson or
 * a heart refill updates them without a reload (AC8). A 1 px bottom rule appears once the
 * page has scrolled.
 */
export function GamificationTopBar({
  courseId,
  className,
  today,
  ...options
}: GamificationTopBarProps) {
  const { status, progress } = useUserProgress(courseId, options);
  const streak = useStreak(courseId, options);
  const hearts = useHearts();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const level = useLevelSummary(
    courseId,
    status === "success" && progress ? progress.completedLessonIds : null,
  );
  // Row 2 (DES-004 FU-2, PD-098): level chip left (courses with levels only), Today right.
  const goal = status === "success" && progress ? progress.dailyGoal : null;
  const row2 =
    level || goal ? (
      <>
        {level && <LevelChip courseId={courseId} summary={level} />}
        {goal && (
          <span className="ms-auto inline-flex">
            <TodayButton courseId={courseId} goal={goal} today={today} {...options} />
          </span>
        )}
      </>
    ) : null;

  if (status === "loading" || hearts.status === "pending") {
    return (
      <Bar
        className={className}
        after={<VisuallyHidden role="status">{TOP_BAR_LOADING_TEXT}</VisuallyHidden>}
      >
        <CourseChipItem courseId={courseId} />
        {(["streak", "xp", "hearts"] as const).map((key) => (
          <li key={key} className={ITEM} data-testid="top-bar-skeleton">
            <Skeleton className={cn("h-6 rounded-full", WIDTH[key])} />
          </li>
        ))}
      </Bar>
    );
  }

  const view = hearts.view;
  const streakState = streak.status === "success" ? streak.streak : null;
  const streakStatus = streak.status === "success" ? streak.streakStatus : null;

  return (
    <Bar className={className} row2={row2}>
      <CourseChipItem courseId={courseId} />
      <li className={ITEM}>
        {streakState && streakStatus ? (
          <span
            role="img"
            aria-label={streakAccessibleName(streakStatus, streakState.current)}
            data-streak-status={streakStatus}
            className={STAT}
          >
            {/* DES-004 4.02: lit (coral) once extended today; outline `fg-muted` otherwise. */}
            <StreakFlameIcon lit={streakStatus === "extended"} className="size-5" />
            <span
              aria-hidden="true"
              className={streakState.current > 0 ? "text-accent-fg" : "text-fg-muted"}
            >
              {streakState.current}
            </span>
          </span>
        ) : (
          <Unavailable label={STREAK_UNAVAILABLE_LABEL} />
        )}
      </li>
      <li className={ITEM}>
        {status === "success" && progress ? (
          <span role="img" aria-label={`Total XP: ${progress.totalXp}`} className={STAT}>
            <BoltIcon size={20} className="text-xp-gold" />
            {/* Number only, no "XP" suffix (DES-004 4.01); the name says "XP". */}
            <span aria-hidden="true" className="text-xp">
              {progress.totalXp}
            </span>
          </span>
        ) : (
          <Unavailable label={XP_UNAVAILABLE_LABEL} />
        )}
      </li>
      <li className={ITEM}>
        <button
          ref={buttonRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={`Hearts: ${view.current} of ${view.max}`}
          onClick={() => setOpen(true)}
          className={cn(
            "-mx-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-2",
            "hover:bg-surface-raised focus-visible:focus-ring",
          )}
        >
          <HeartsMeter
            current={view.current}
            max={view.max}
            tone="rose"
            className="[&>span]:text-body-lg [&>svg]:size-5"
          />
        </button>
        <HeartsDialog
          open={open}
          onClose={() => setOpen(false)}
          view={view}
          returnFocusRef={buttonRef}
        />
      </li>
    </Bar>
  );
}
