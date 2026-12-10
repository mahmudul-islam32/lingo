import type { ReactNode, Ref } from "react";
import { IconButton, Lumi, cn } from "@/components/ui";
import { ArrowLeftIcon } from "../icons";

/** Steps when the course offers a start level choice (PLT-025); 3 without it. */
export const TOTAL_STEPS = 4;

/** Accessible name of the step progress bar (CON-006 2.2). */
export const PROGRESS_LABEL = "Setup progress";

/** "Step 2 of 4": the progress bar's `aria-valuetext` (CON-006 2.2). */
export function stepValueText(step: number, total: number): string {
  return `Step ${step} of ${total}`;
}

/** Shared bottom area: pinned while the list scrolls; in the flow under 240 px (200 % zoom). */
export const STEP_FOOTER =
  "sticky bottom-0 -mx-4 mt-auto flex flex-col gap-3.5 bg-canvas px-4 pt-6 " +
  "pb-[calc(env(safe-area-inset-bottom)+1.5rem)] max-[239px]:static";

export interface StepProgressProps {
  step: number;
  total: number;
  /** The segment of `step` grows in (only when the learner moved forward). */
  animateCurrent?: boolean;
}

/**
 * DES-006 6.O5–6.O6: `total` segments, done and current `primary`, later `border-muted`.
 * One `progressbar` named "Setup progress" with "Step n of total"; segments `aria-hidden`.
 */
export function StepProgress({ step, total, animateCurrent = false }: StepProgressProps) {
  return (
    <div
      role="progressbar"
      aria-label={PROGRESS_LABEL}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-valuetext={stepValueText(step, total)}
      className="flex min-w-0 flex-1 gap-1"
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          data-filled={index < step ? "" : undefined}
          className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-border-muted"
        >
          {index < step && (
            <span
              className={cn(
                "absolute inset-0 origin-left rounded-full bg-primary",
                animateCurrent &&
                  index === step - 1 &&
                  "motion-safe:animate-[onboarding-segment-fill_var(--duration-base)_var(--ease-out-soft)]",
              )}
            />
          )}
        </span>
      ))}
    </div>
  );
}

export interface StepLayoutProps {
  /** `id` of the `<h1>`, used to name the step's radio group. */
  headingId: string;
  headingRef: Ref<HTMLHeadingElement>;
  title: string;
  /** 1-based step number (2 … total; the Welcome step has its own layout). */
  step: number;
  /** Number of steps in this run (3 when the start level step is skipped). */
  total?: number;
  /** True when this step was reached with Continue (its progress segment grows in). */
  forward?: boolean;
  onBack: () => void;
  /** Lumi's one-line speech bubble (CON-006 2.3–2.5); decorative. */
  bubble: string;
  /** Uppercase label above the options, e.g. "I want to learn". */
  eyebrow: string;
  /** Muted line under the eyebrow, e.g. "For English speakers". */
  caption?: ReactNode;
  children?: ReactNode;
  /** Primary action area, pinned to the bottom of the screen. */
  footer: ReactNode;
}

/**
 * Frame of onboarding steps 2–4 (DES-006 6.O5–6.O7, 6.O14): Back + progress bar, Lumi
 * with a speech bubble (`aria-hidden`, it repeats the title), the step's one `<h1>`
 * (`text-title`, focus target with `tabIndex={-1}`, no ring), eyebrow, optional caption,
 * the options and a footer pinned to the bottom above the safe area.
 */
export function StepLayout({
  headingId,
  headingRef,
  title,
  step,
  total = TOTAL_STEPS,
  forward = false,
  onBack,
  bubble,
  eyebrow,
  caption,
  children,
  footer,
}: StepLayoutProps) {
  return (
    <div className="flex flex-1 flex-col motion-safe:animate-fade-in">
      <div className="-ml-2 flex min-h-14 items-center gap-2">
        <IconButton
          label="Back"
          icon={<ArrowLeftIcon />}
          onClick={onBack}
          className="text-fg enabled:hover:text-fg"
        />
        <StepProgress step={step} total={total} animateCurrent={forward} />
      </div>
      <div aria-hidden="true" className="mt-1 flex items-center gap-2.5" data-testid="step-lumi">
        <Lumi pose="happy" size="sm" className="shrink-0" />
        <p className="min-w-0 rounded-[0.25rem_1.125rem_1.125rem_1.125rem] border-2 border-border bg-surface px-3.5 py-2 text-body font-semibold">
          {bubble}
        </p>
      </div>
      <h1
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        className="mt-4 font-display text-title text-balance outline-none"
      >
        {title}
      </h1>
      <p className="mt-6 eyebrow text-fg-muted">{eyebrow}</p>
      {caption && <p className="mt-0.5 text-body text-fg-muted">{caption}</p>}
      <div className="mt-3 flex flex-col">{children}</div>
      <div className={STEP_FOOTER}>{footer}</div>
    </div>
  );
}
