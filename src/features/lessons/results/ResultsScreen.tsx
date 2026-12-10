"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { isReviewResult, type GoalPlanStatus, type LessonResult } from "@/contracts";
import {
  BoltIcon,
  Button,
  CheckIcon,
  Lumi,
  MOTION,
  StatTile,
  VisuallyHidden,
  type IconProps,
} from "@/components/ui";
import { useProgressInputs } from "@/features/gamification";
import { CelebrationBanner } from "./CelebrationBanner";
import { formatAccuracy, formatDuration } from "./format";
import { computeLessonImpact } from "./lesson-impact";
import { focusForModality } from "../player/focus-modality";
import { ResultsGamificationRows } from "./ResultsGamificationRows";
import { canAnimateCountUp, useCountUp } from "./use-count-up";
import { useSaveResult, type SaveLessonResult } from "./use-save-result";

export interface ResultsScreenProps {
  /**
   * The finished lesson, built with `toLessonResult(summary, { id })` (XP from
   * `calculateXp`). Keep the same object/id across renders: the screen saves it once.
   */
  result: LessonResult;
  /** `ProgressRepository.saveLessonResult` (PLT-008). Runs in the background. */
  save: SaveLessonResult;
  /**
   * Primary "Continue": back to Learn (`/`), or to Practice (`/practice`) after a review.
   * Works whatever the save status.
   */
  onContinue: () => void;
  /** Called once the result is stored (e.g. invalidate `["progress", courseId]`). */
  onSaved?: (result: LessonResult) => void;
  /**
   * Optional secondary "Practice again" (replay the same lesson, PD-008); after a review
   * it reads "Review more" (LES-023 AC 11) and should start a new review.
   */
  onRetryLesson?: () => void;
  /**
   * LES-022: the goal-date status (`useGoalPlan()`, GAM-013) computed after this lesson's
   * result is saved (PLT-027 passes it). Shows one row under the daily-goal row for
   * `on-track`, `raise-goal`, `tight` and `reached`; nothing for `date-passed`, `null`
   * (no plan) or `undefined` (absent / still loading), so the screen is as before.
   * Ignored for a review result (LES-023 AC 10: a review never changes lessons left).
   */
  goalPlan?: GoalPlanStatus | null | undefined;
}

export const RESULTS_HEADING = "Lesson complete!";
export const SAVE_ERROR_MESSAGE = "We couldn't save this lesson on your device.";
/** Review mode (LES-023 AC 10–11). */
export const REVIEW_RESULTS_HEADING = "Review complete!";
export const REVIEW_SAVE_ERROR_MESSAGE = "We couldn't save this review on your device.";
export const REVIEW_MORE_LABEL = "Review more";

/** Copy that differs between a lesson and a review result (LES-023). */
interface ResultsCopy {
  heading: string;
  statsLabel: string;
  saveError: string;
  saved: string;
  retry: string;
  perfect: (bonus: number) => string;
}

const LESSON_COPY: ResultsCopy = {
  heading: RESULTS_HEADING,
  statsLabel: "Lesson stats",
  saveError: SAVE_ERROR_MESSAGE,
  saved: "Lesson saved.",
  retry: "Practice again",
  perfect: (bonus) => perfectLessonText(bonus),
};

const REVIEW_COPY: ResultsCopy = {
  heading: REVIEW_RESULTS_HEADING,
  statsLabel: "Review stats",
  saveError: REVIEW_SAVE_ERROR_MESSAGE,
  saved: "Review saved.",
  retry: REVIEW_MORE_LABEL,
  perfect: (bonus) => perfectReviewText(bonus),
};
/** How long the celebration stays in the live region before it is emptied (FIX-010). */
export const ANNOUNCEMENT_CLEAR_MS = 1000;

/** Confetti length (DES-003 3.19: `--duration-celebrate`, once, skippable). */
export const CONFETTI_MS = MOTION.duration.celebrate;

/**
 * 4–6 token-coloured squares (8–12 px) inside Lumi's box only, never behind text
 * (DES-003 3.19). Positions are percentages of the box (343 × 176 at 375 px).
 */
const CONFETTI = [
  { left: "20%", top: "11%", size: 12, rotate: 20, color: "bg-accent" },
  { left: "76%", top: "17%", size: 10, rotate: 0, color: "bg-xp-gold" },
  { left: "18%", top: "74%", size: 9, rotate: 45, color: "bg-night-500" },
  { left: "79%", top: "73%", size: 12, rotate: -15, color: "bg-pink-400" },
  { left: "9%", top: "42%", size: 8, rotate: 30, color: "bg-success" },
  { left: "88%", top: "45%", size: 9, rotate: -30, color: "bg-accent" },
] as const;

/** Whether the confetti may play: Web Animations API and no reduced motion. */
export function canPlayConfetti(): boolean {
  if (!canAnimateCountUp()) return false;
  return typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
}

/** Clock for the "Time" tile (decorative; the label says "Time"). */
function ClockIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

/**
 * Lumi `celebrating` (160 px) on a 176 px indigo-tint circle; on short screens (< 740 px)
 * 96 px on 112 px so everything fits 375 × 667. The confetti plays once inside this box.
 */
function CelebrationArt({ confetti, onDone }: { confetti: boolean; onDone: () => void }) {
  const layerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!confetti || !layerRef.current) return;
    const pieces = Array.from(layerRef.current.children) as HTMLElement[];
    const animations = pieces.map((piece, i) => {
      const rotate = CONFETTI[i]?.rotate ?? 0;
      return piece.animate(
        [
          { opacity: 0, transform: `rotate(${rotate}deg) scale(0)` },
          { opacity: 1, transform: `rotate(${rotate}deg) scale(1)`, offset: 0.25 },
          { opacity: 1, transform: `rotate(${rotate + 20}deg) scale(1)`, offset: 0.7 },
          { opacity: 0, transform: `rotate(${rotate + 30}deg) scale(0.8)` },
        ],
        {
          duration: CONFETTI_MS,
          delay: i * 40,
          easing: `cubic-bezier(${MOTION.ease.outSoft.join(",")})`,
          fill: "forwards",
        },
      );
    });
    const last = animations[animations.length - 1];
    if (last) last.onfinish = onDone;
    return () => animations.forEach((animation) => animation.cancel());
  }, [confetti, onDone]);

  return (
    // The only flexible block: 176 px when there is room, shrinking (down to 64 px) so the
    // stats, rows and Continue always fit without scrolling (LES-022 AC 8).
    <div
      aria-hidden="true"
      data-testid="results-art"
      className="relative flex min-h-16 w-full shrink basis-44 items-center justify-center"
    >
      <span className="absolute aspect-square h-full max-h-44 rounded-full bg-primary-tint" />
      <Lumi pose="celebrating" size="lg" className="relative h-[91%] max-h-40 w-auto" />
      {confetti && (
        <span
          ref={layerRef}
          data-testid="results-confetti"
          className="pointer-events-none absolute inset-0 motion-reduce:hidden"
        >
          {CONFETTI.map((piece) => (
            <span
              key={`${piece.left}-${piece.top}`}
              className={`absolute rounded-[2px] opacity-0 ${piece.color}`}
              style={{
                left: piece.left,
                top: piece.top,
                width: piece.size,
                height: piece.size,
              }}
            />
          ))}
        </span>
      )}
    </div>
  );
}

/** "Perfect lesson! +5 bonus XP" (LES-008 AC 5). */
export function perfectLessonText(bonus: number): string {
  return `Perfect lesson! +${bonus} bonus XP`;
}

/** "Perfect review! +5 bonus XP" (LES-023: same bonus as a lesson, PD-079). */
export function perfectReviewText(bonus: number): string {
  return `Perfect review! +${bonus} bonus XP`;
}

/**
 * LES-008 results screen. Presentational: the route (PLT-007) builds the result and
 * passes the repository's save function. Fits 375 × 667 without scrolling.
 * Design v3 (DES-003): a centred block with 20 px gaps (12 px under 740 px height):
 * Lumi on a 176 px tint circle with one-off confetti, the heading, the bonus pill, three
 * white `StatTile layout="stacked"` tiles, one card with the streak and daily-goal rows,
 * then Continue and the optional "Practice again". XP counts up with a spring; a tap
 * anywhere skips both; reduced motion has neither.
 * Each line is shown once (FIX-010): the gold pill only for the perfect-lesson bonus;
 * the streak and goal events live in their rows (and the polite announcement, AC 7).
 *
 * Review mode (LES-023), chosen by the result's kind (`isReviewResult`): heading
 * "Review complete!", the same XP / time / accuracy tiles, streak and daily-goal rows,
 * no goal-date row, and "Review more" instead of "Practice again".
 */
export function ResultsScreen({
  result,
  save,
  onContinue,
  onSaved,
  onRetryLesson,
  goalPlan: goalPlanProp,
}: ResultsScreenProps) {
  const review = isReviewResult(result);
  const copy = review ? REVIEW_COPY : LESSON_COPY;
  const goalPlan = review ? undefined : goalPlanProp;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  const { status, retry } = useSaveResult(result, save, onSaved);
  // DES-003 3.19/3.20: confetti once, XP count-up; a tap anywhere jumps to the end state.
  const [celebrating, setCelebrating] = useState(canPlayConfetti);
  const [skipped, setSkipped] = useState(false);
  const xpShown = useCountUp(result.xpEarned, undefined, skipped);
  const endCelebration = useCallback(() => setCelebrating(false), []);
  const skipCelebration = useCallback(() => {
    setSkipped(true);
    setCelebrating(false);
  }, []);
  const perfectBonus = result.xp.perfectBonus;

  // LES-010: streak and daily goal before/after this lesson. The query is normally warm
  // from the lesson player; if not, the rows appear as soon as the local read resolves.
  // Pure and a single pass over the results, so it simply runs on every render.
  const impact = computeLessonImpact(result, useProgressInputs(result.courseId));
  const celebration = impact?.celebration ?? null;
  const pillText = perfectBonus > 0 ? copy.perfect(perfectBonus) : null;
  useEffect(() => {
    // Page load: no focus ring for touch users (the heading has no ring anyway).
    focusForModality(headingRef.current);
  }, []);

  // AC 7: announce the celebration once per result, after the heading focus has run.
  const [announcement, setAnnouncement] = useState("");
  const announcedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!celebration || announcedFor.current === result.id) return;
    announcedFor.current = result.id;
    const text = celebration;
    let fired = false;
    const frame = requestAnimationFrame(() => {
      fired = true;
      setAnnouncement(text);
    });
    return () => {
      if (fired) return;
      cancelAnimationFrame(frame);
      announcedFor.current = null; // StrictMode / unmount before the frame: try again
    };
  }, [celebration, result.id]);
  // FIX-010: once spoken, empty the live region so reading the page (browse mode) meets
  // the line only once, in its row. Clearing a polite region is not announced.
  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(""), ANNOUNCEMENT_CLEAR_MS);
    return () => clearTimeout(timer);
  }, [announcement]);

  return (
    // A tap anywhere skips the celebration (not a control: keyboard users get no motion
    // that needs skipping beyond 1.2 s, and reduced motion has none at all).
    <section
      aria-labelledby={headingId}
      onPointerDown={skipCelebration}
      className="mx-auto flex h-dvh w-full max-w-md flex-col bg-canvas px-4 pt-[max(1rem,env(safe-area-inset-top))] text-fg [@media(min-height:740px)]:pt-[max(1.5rem,env(safe-area-inset-top))]"
    >
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center-safe gap-3 text-center [@media(min-height:740px)]:gap-5">
        <CelebrationArt confetti={celebrating && !skipped} onDone={endCelebration} />

        <h1
          ref={headingRef}
          id={headingId}
          tabIndex={-1}
          className="shrink-0 font-display text-display text-center focus:outline-none"
        >
          {copy.heading}
        </h1>

        {pillText && <CelebrationBanner text={pillText} />}

        {/* One column under 340 px (200 % zoom, DES-003 3.23), three from a phone width up. */}
        <ul
          aria-label={copy.statsLabel}
          className="grid w-full shrink-0 grid-cols-1 gap-x-3 gap-y-3 min-[340px]:grid-cols-3 min-[340px]:gap-y-0"
        >
          <StatTile
            as="li"
            layout="stacked"
            tone="gold"
            label="Total XP"
            icon={<BoltIcon size={20} />}
            className="min-w-0"
            value={
              <>
                <span aria-hidden="true" data-testid="xp-count">
                  {xpShown}
                </span>
                <VisuallyHidden>{result.xpEarned}</VisuallyHidden>
              </>
            }
          />
          <StatTile
            as="li"
            layout="stacked"
            tone="indigo"
            label="Time"
            icon={<ClockIcon size={20} />}
            className="min-w-0"
            value={formatDuration(result.durationMs)}
          />
          <StatTile
            as="li"
            layout="stacked"
            tone="green"
            label="Accuracy"
            icon={<CheckIcon size={20} strokeWidth={3} />}
            className="min-w-0"
            // A narrow no-break space keeps "100 %" on one line in a 106 px tile.
            value={
              <span className="whitespace-nowrap">
                {formatAccuracy(result.accuracy).replace(" ", "\u202f")}
              </span>
            }
          />
          {impact && <ResultsGamificationRows impact={impact} goalPlan={goalPlan} />}
        </ul>

        {status === "error" && (
          <div
            role="alert"
            className="flex w-full shrink-0 flex-col items-center gap-2 rounded-card border-2 border-danger-border bg-danger-tint p-3 text-danger-fg"
          >
            <p className="font-bold">{copy.saveError}</p>
            <Button variant="secondary" size="md" onClick={retry}>
              Try again
            </Button>
          </div>
        )}
        <VisuallyHidden role="status">{status === "saved" ? copy.saved : ""}</VisuallyHidden>
        <VisuallyHidden aria-live="polite" data-testid="celebration-announcement">
          {announcement}
        </VisuallyHidden>
      </div>

      <div className="flex shrink-0 flex-col gap-1 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] [@media(min-height:740px)]:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <Button variant="primary" size="lg" fullWidth onClick={onContinue}>
          Continue
        </Button>
        {onRetryLesson && (
          <Button variant="ghost" size="md" fullWidth onClick={onRetryLesson}>
            {copy.retry}
          </Button>
        )}
      </div>
    </section>
  );
}
