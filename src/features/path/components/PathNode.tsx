"use client";

import Link from "next/link";
import {
  memo,
  useId,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import type { Slug } from "@/contracts";
import { CheckIcon, HeartIcon, StarIcon, cn } from "@/components/ui";
import { canStartNode, lessonHref, type PathNodeDisplay } from "../rules";
import {
  NO_HEARTS_TEXT,
  PRACTICE_EARNS_HEARTS_TEXT,
  nodeAccessibleName,
  nodePillText,
} from "./copy";
import { DoneNode } from "./DoneNodePopover";
import { HalfRingIcon } from "./HalfRingIcon";
import { LockIcon } from "./LockIcon";
import { OpenLockIcon } from "./OpenLockIcon";

/**
 * Zig-zag (DES-004 4.06): `translateX` by path index, 0, 56, 80, 56, 0, -56, -80, -56 px.
 * Flow layout (no absolute positions), so a two-line title pushes the next node down.
 * Under 360 px the swing is smaller and under 240 px (200 % zoom) there is none, so
 * titles stay on screen (WCAG 1.4.10).
 */
const ZIGZAG = [
  "translate-x-0",
  "translate-x-14 max-[359px]:translate-x-6 max-[239px]:translate-x-0",
  "translate-x-20 max-[359px]:translate-x-8 max-[239px]:translate-x-0",
  "translate-x-14 max-[359px]:translate-x-6 max-[239px]:translate-x-0",
  "translate-x-0",
  "-translate-x-14 max-[359px]:-translate-x-6 max-[239px]:translate-x-0",
  "-translate-x-20 max-[359px]:-translate-x-8 max-[239px]:translate-x-0",
  "-translate-x-14 max-[359px]:-translate-x-6 max-[239px]:translate-x-0",
] as const;

/**
 * Node disc per state (design v2; v3 DES-004: every disc 72 px). Solid bottom edges,
 * never a blur. Tokens only (AC17).
 * - completed: indigo with a white check (`shadow-3d-node`).
 * - available / in progress (the frontier, "current"): coral with a white icon and a soft
 *   coral halo (`shadow-3d-node-current`). White on coral is 3.3:1: icon only (ADR-014).
 * - locked: `surface-raised` with a 2 px `border-muted` ring and a muted lock (4.08).
 * - open (a skipped-level lesson, GAM-011): the same circle with an indigo open lock.
 */
const DISC: Record<PathNodeDisplay, string> = {
  completed: "bg-primary text-on-primary shadow-3d-node",
  available: "bg-accent text-on-accent shadow-3d-node-current",
  in_progress: "bg-accent text-on-accent shadow-3d-node-current",
  locked: "border-2 border-border-muted bg-surface-raised text-fg-muted shadow-3d-node-locked",
  open: "border-2 border-border-muted bg-surface-raised text-primary shadow-3d-node-locked",
};

const CONTROL =
  "group flex w-40 max-w-full flex-col items-center rounded-card px-1 pb-1 text-center " +
  "focus-visible:focus-ring";

function StateIcon({ state }: { state: PathNodeDisplay }) {
  switch (state) {
    case "completed":
      return <CheckIcon size={32} strokeWidth={3} data-icon="check" />;
    case "available":
      return <StarIcon size={32} data-icon="star" />;
    case "in_progress":
      return <HalfRingIcon size={32} />;
    case "locked":
      return <LockIcon size={28} />;
    case "open":
      return <OpenLockIcon size={28} />;
  }
}

export interface PathNodeItemProps {
  lessonId: Slug;
  /**
   * 1-based lesson number: global (`lessonNumberOf`) without `unitNumber`, within the unit
   * with it (GAM-010).
   */
  number: number;
  /** Unit number within its level (GAM-010 AC5); `null`/omitted for courses without levels. */
  unitNumber?: number | null;
  title: string;
  /** Node state, or `open` for a skipped-level lesson (`pathNodeDisplay`, GAM-011). */
  state: PathNodeDisplay;
  /** Position on the path, drives the zigzag offset. */
  index: number;
  /**
   * `HeartsView.canStartLesson`. False (0 hearts): not-completed playable nodes become
   * dialog buttons (AC9, AC10); completed ones stay links (practice, GAM-011 AC15).
   */
  canStartLesson: boolean;
  /**
   * Called for nodes that don't navigate: locked ones (AC8) and, at 0 hearts, playable
   * not-completed ones (AC9). `element` is the activated control, for focus return. Keep it stable
   * (`useCallback`): nodes are memoised (GAM-010 performance).
   */
  onBlockedActivate: (lessonId: Slug, element: HTMLElement) => void;
  /** Optional: called when a lesson link is followed (navigation itself is the link's). */
  onNavigate?: (lessonId: Slug) => void;
  controlRef?: Ref<HTMLAnchorElement | HTMLButtonElement>;
  /**
   * The node was unlocked since the learner last saw the path (DES-004 4.12): the disc
   * pops once and the pill fades in (motion-safe only).
   */
  justUnlocked?: boolean;
}

/**
 * One lesson on the path (`<li>`). Playable nodes that may start (`canStartNode`) are a
 * `next/link` to `/lesson/<id>` (AC7; Space also follows it, like a button). Completed
 * nodes (any hearts: practice, GAM-011) are a button that opens a popover with "Start
 * again" (DES-004 4.10). Locked nodes and, at
 * 0 hearts, not-completed playable ones are a native `<button>`; locked ones are
 * `aria-disabled` but stay focusable (AC8).
 *
 * Memoised (GAM-010): with 60+ lessons, a parent update (hearts clock, a level toggle,
 * one finished lesson) only re-renders the nodes whose props changed.
 */
export const PathNodeItem = memo(function PathNodeItem({
  lessonId,
  number,
  unitNumber = null,
  title,
  state,
  index,
  canStartLesson,
  onBlockedActivate,
  onNavigate,
  controlRef,
  justUnlocked = false,
}: PathNodeItemProps) {
  const noHeartsId = useId();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const locked = state === "locked";
  const completed = state === "completed";
  const navigates = canStartNode(
    { state: state === "open" ? "available" : state },
    {
      canStartLesson,
    },
  );
  // At 0 hearts: "No hearts left" on nodes that can't start, "Practice: earns hearts" on
  // completed ones that still can (GAM-011 AC16).
  const heartsNote =
    locked || canStartLesson ? null : navigates ? PRACTICE_EARNS_HEARTS_TEXT : NO_HEARTS_TEXT;
  const name = nodeAccessibleName(number, title, state, unitNumber);
  const className = cn(CONTROL, locked ? "cursor-not-allowed" : "cursor-pointer");

  const current = state === "available" || state === "in_progress";
  const content: ReactNode = (
    <>
      {current && (
        // "Start · Lesson 3" above the current node (screen 2). Visible copy only: the
        // name below already says "up next. Start" / "in progress. Continue".
        <span
          aria-hidden="true"
          data-testid="path-node-pill"
          className={cn(
            "mb-3.5 rounded-chip border-2 border-border bg-surface px-3.5 py-1.5 text-body font-bold whitespace-nowrap text-primary shadow-3d-card",
            justUnlocked && "motion-safe:animate-fade-in",
          )}
        >
          {nodePillText(state, number)}
        </span>
      )}
      <span
        aria-hidden="true"
        data-testid="path-node-disc"
        className={cn(
          "flex size-18 shrink-0 items-center justify-center rounded-full",
          "motion-safe:transition-[transform,box-shadow] motion-safe:duration-(--duration-instant)",
          !locked && "group-active:translate-y-0.5",
          justUnlocked && "motion-safe:animate-pop",
          DISC[state],
        )}
      >
        <StateIcon state={state} />
      </span>
      {/*
        FIX-002 (WCAG 2.5.3): the name comes from this text, not an aria-label. It holds
        the visible title plus the numbering, punctuation and state words that only screen
        readers need (DES-004 4.07: one visible line, the title). The visible copy is
        aria-hidden so it isn't read twice.
      */}
      <span className="sr-only">{name}</span>
      <span
        aria-hidden="true"
        data-testid="path-node-title"
        className={cn(
          "mt-2.5 line-clamp-2 max-w-40 text-center text-body font-semibold break-words",
          locked ? "text-fg-muted" : "text-fg",
        )}
      >
        {title}
      </span>
      {heartsNote && (
        <span
          id={noHeartsId}
          aria-hidden="true"
          className="mt-0.5 flex items-center gap-1 text-caption text-fg-muted"
          data-testid="path-node-hearts-note"
        >
          <HeartIcon filled={false} size="sm" />
          {heartsNote}
        </span>
      )}
    </>
  );

  return (
    <li
      data-path-node={lessonId}
      className={cn(
        "relative flex min-h-28 flex-col items-center pb-3",
        ZIGZAG[index % ZIGZAG.length],
        popoverOpen && "z-20",
      )}
    >
      {completed && navigates ? (
        // DES-004 4.10: a done node opens a popover with "Start again" (the lesson route).
        <DoneNode
          lessonId={lessonId}
          title={title}
          className={className}
          describedBy={heartsNote ? noHeartsId : undefined}
          controlRef={controlRef as Ref<HTMLButtonElement>}
          open={popoverOpen}
          onOpenChange={setPopoverOpen}
          onNavigate={onNavigate}
        >
          {content}
        </DoneNode>
      ) : navigates ? (
        <Link
          ref={controlRef as Ref<HTMLAnchorElement>}
          href={lessonHref(lessonId)}
          data-state={state}
          aria-describedby={heartsNote ? noHeartsId : undefined}
          className={className}
          onClick={() => onNavigate?.(lessonId)}
          onKeyDown={(event: KeyboardEvent<HTMLAnchorElement>) => {
            // AC7: Space opens the lesson too (links only react to Enter natively).
            if (event.key === " ") {
              event.preventDefault();
              event.currentTarget.click();
            }
          }}
        >
          {content}
        </Link>
      ) : (
        <button
          ref={controlRef as Ref<HTMLButtonElement>}
          type="button"
          aria-disabled={locked ? "true" : undefined}
          aria-describedby={heartsNote ? noHeartsId : undefined}
          data-state={state}
          className={className}
          onClick={(event: MouseEvent<HTMLButtonElement>) =>
            onBlockedActivate(lessonId, event.currentTarget)
          }
        >
          {content}
        </button>
      )}
    </li>
  );
});
