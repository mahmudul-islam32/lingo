"use client";

import type { AnswerCheckResult, Exercise, LanguageCode } from "@/contracts";
import { Button } from "@/components/ui";
import { FeedbackPanel } from "../feedback/FeedbackPanel";
import type { ExerciseFooterAction } from "../exercises/types";
import { LESSON_FOOTER_CLASS } from "./footer";

export interface ActionBarProps {
  /** Feedback shown after "Check"; when set, the panel replaces the "Check" button. */
  feedback: { result: AnswerCheckResult; exercise: Exercise; key: string } | null;
  /** True when the current exercise reports an answer ready. */
  canCheck: boolean;
  /**
   * Caption above a disabled "Check" (DES-003 3.08: "Match all pairs" while a
   * self-completing match-pairs board is played, so the footer is never empty).
   */
  caption?: string;
  /** Replaces "Check" with an exercise's own action (DES-003 3.13: "Skip"). */
  footerAction?: ExerciseFooterAction | null;
  /** Label of the check button (TELC-001: "Continue" on explain cards). Default "Check". */
  checkLabel?: string;
  learningLanguage: LanguageCode;
  knownLanguage: LanguageCode;
  onCheck: () => void;
  onContinue: () => void;
  /** Injectable heading randomness for the feedback panel (tests). */
  random?: () => number;
}

/**
 * Bottom bar: the full-width "Check" button (grey and flat while disabled, indigo with a
 * 3D edge when an answer is ready; design v2 screens 3-4), replaced by the feedback sheet
 * after a check (LES-003). DES-003: white footer with a 1 px top rule on the canvas lesson;
 * match pairs show a caption over a disabled Check; an exercise may swap Check for its own
 * action (listen, audio unavailable: "Skip").
 */
export function ActionBar({
  feedback,
  canCheck,
  caption,
  footerAction = null,
  checkLabel = "Check",
  learningLanguage,
  knownLanguage,
  onCheck,
  onContinue,
  random,
}: ActionBarProps) {
  return (
    <div className="sticky bottom-0 z-10 shrink-0">
      {feedback ? (
        <FeedbackPanel
          key={feedback.key}
          result={feedback.result}
          exercise={feedback.exercise}
          learningLanguage={learningLanguage}
          knownLanguage={knownLanguage}
          onContinue={onContinue}
          random={random}
        />
      ) : (
        <div className={LESSON_FOOTER_CLASS}>
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
            {footerAction ? (
              <Button variant="primary" size="lg" fullWidth onClick={footerAction.onPress}>
                {footerAction.label}
              </Button>
            ) : (
              <>
                {caption && (
                  <p
                    data-testid="footer-caption"
                    className="text-center text-caption text-fg-muted"
                  >
                    {caption}
                  </p>
                )}
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={!canCheck || caption !== undefined}
                  onClick={onCheck}
                >
                  {checkLabel}
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
