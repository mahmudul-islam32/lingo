"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { DailyGoalProgress, Slug } from "@/contracts";
import { CheckIcon, cn } from "@/components/ui";
import type { UseProgressOptions } from "../hooks/use-user-progress";
import { goalValueText, isGoalReached } from "../rules/daily-goal-format";
import { DailyGoalRing, MiniGoalRing } from "./DailyGoalRing";
import { StreakLumi } from "./StreakLumi";

export const TODAY_TITLE = "Today";

/** "Daily goal 0 / 10 XP. Open Today" (PD-098): contains the visible "0 / 10 XP". */
export function todayButtonName(goal: Pick<DailyGoalProgress, "earnedXp" | "goalXp">): string {
  return `Daily goal ${goalValueText(goal)}. Open ${TODAY_TITLE}`;
}

/** Space kept free for the bottom navigation under the popover. */
const BOTTOM_NAV_CLEARANCE = 88;
/** Minimum distance from the viewport edges. */
const EDGE = 16;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getAttribute("aria-hidden") !== "true",
  );
}

export interface TodayButtonProps extends UseProgressOptions {
  courseId: Slug;
  goal: Pick<DailyGoalProgress, "earnedXp" | "goalXp">;
  /** Extra content after the daily goal ring, e.g. the goal-plan card (PD-098). */
  today?: ReactNode;
}

/**
 * The top bar's "Today" button (DES-004 FU-2, PD-098): a 20 px goal ring + "0 / 10 XP" that
 * opens a non-modal popover (built like the done-node popover) with the streak message,
 * the daily goal ring and the `today` slot. `role="dialog"` labelled by its "Today" h2;
 * focus moves to the first control (or the dialog), Tab is trapped, Escape or a tap
 * outside closes it and returns focus to the button. Never opens by itself.
 */
export function TodayButton({ courseId, goal, today, ...options }: TodayButtonProps) {
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [maxHeight, setMaxHeight] = useState<number | undefined>(undefined);
  const titleId = useId();
  const dialogId = useId();
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const reached = isGoalReached(goal);

  function close(returnFocus: boolean) {
    setOpen(false);
    setLeft(null);
    if (returnFocus) buttonRef.current?.focus();
  }

  // Right-aligned under the button, kept inside the viewport.
  useLayoutEffect(() => {
    if (!open) return;
    const wrapper = wrapperRef.current;
    const popover = popoverRef.current;
    if (!wrapper || !popover) return;
    const box = wrapper.getBoundingClientRect();
    const width = popover.offsetWidth;
    const viewport = document.documentElement.clientWidth || window.innerWidth;
    const desired = box.right - width;
    const clamped = Math.min(Math.max(desired, EDGE), Math.max(EDGE, viewport - EDGE - width));
    setLeft(clamped - box.left);
    // Never under the bottom navigation: scroll inside instead (200 % zoom, short screens).
    const top = box.bottom + 8;
    setMaxHeight(Math.max(120, window.innerHeight - top - BOTTOM_NAV_CLEARANCE));
  }, [open]);

  useEffect(() => {
    if (!open || left === null) return;
    const popover = popoverRef.current;
    if (!popover) return;
    // The dialog itself (DES-004 review note 1): at 200 % zoom it opens showing its
    // "Today" heading; Tab then moves into its controls.
    popover.focus();
  }, [open, left]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (!target || wrapperRef.current?.contains(target)) return;
      setOpen(false);
      setLeft(null);
      const button = buttonRef.current;
      setTimeout(() => button?.focus({ preventScroll: true }), 0);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function onPopoverKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key !== "Tab") return;
    const popover = popoverRef.current;
    if (!popover) return;
    const items = focusables(popover);
    event.preventDefault();
    if (items.length === 0) {
      popover.focus();
      return;
    }
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = event.shiftKey
      ? index <= 0
        ? items.length - 1
        : index - 1
      : index === -1 || index === items.length - 1
        ? 0
        : index + 1;
    items[next]?.focus();
  }

  return (
    <span ref={wrapperRef} className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={todayButtonName(goal)}
        data-testid="today-button"
        data-reached={reached ? "true" : "false"}
        onClick={() => (open ? close(false) : setOpen(true))}
        className={cn(
          "inline-flex min-h-8 items-center gap-1.5 rounded-chip px-2 text-caption font-bold tabular-nums",
          reached ? "text-success-fg" : "text-fg",
          "hover:bg-surface-raised focus-visible:focus-ring",
          // 44 px hit area around the 32 px button, like the level chip.
          "relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-['']",
        )}
      >
        <MiniGoalRing goal={goal} />
        <span aria-hidden="true">{goalValueText(goal)}</span>
        {reached && <CheckIcon size={14} />}
      </button>
      {open && (
        <div
          ref={popoverRef}
          id={dialogId}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          data-testid="today-popover"
          onKeyDown={onPopoverKeyDown}
          style={left === null ? { visibility: "hidden", left: 0 } : { left, maxHeight }}
          className={cn(
            "absolute top-full z-30 mt-2 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-4",
            "overflow-y-auto",
            "rounded-card border-2 border-border bg-surface p-4 text-left focus:outline-none",
            // The one blur shadow in the app: overlays only (DES-004).
            "shadow-[0_3px_0_var(--color-border),0_12px_32px_rgb(15_23_42/0.16)]",
            "motion-safe:animate-fade-in",
          )}
        >
          <h2 id={titleId} className="font-display text-heading text-fg">
            {TODAY_TITLE}
          </h2>
          <StreakLumi courseId={courseId} {...options} />
          <div aria-hidden="true" className="h-px bg-border" />
          <DailyGoalRing courseId={courseId} {...options} />
          {today}
        </div>
      )}
    </span>
  );
}
