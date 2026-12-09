"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  clozeCorrectSentence,
  type AnswerCheckResult,
  type Exercise,
  type LanguageCode,
  isUngradedExerciseType,
  richTextToPlain,
} from "@/contracts";
import { Button, CheckIcon, CrossIcon, Lumi, RichText, cn } from "@/components/ui";
import { focusForModality } from "../player/focus-modality";
import { INCORRECT_HEADING, pickCorrectHeading } from "./headings";

export interface FeedbackPanelProps {
  result: AnswerCheckResult;
  exercise: Exercise;
  learningLanguage: LanguageCode;
  /** Defaults to `learningLanguage` when absent; used for answers in the known language. */
  knownLanguage?: LanguageCode;
  onContinue: () => void;
  /** Injectable for deterministic tests; defaults to `Math.random`. */
  random?: () => number;
}

/** Language of `correctAnswer` for an exercise, for the `lang` attribute. */
export function correctAnswerLanguage(
  exercise: Exercise,
  learningLanguage: LanguageCode,
  knownLanguage: LanguageCode,
): LanguageCode {
  if (exercise.type === "word_bank_translate") {
    return exercise.direction === "to_known" ? knownLanguage : learningLanguage;
  }
  // Multiple-choice options, listen and speak answers and the cloze sentence are in the
  // learning language (LES-004 technical notes; CON-001 content; ADR-009).
  return learningLanguage;
}

/**
 * DES-003 3.15: choice exercises mark the right option on screen, so the sheet shows no
 * "Correct answer" block for them (match pairs never reach an incorrect sheet).
 */
const ANSWER_ON_SCREEN: ReadonlySet<Exercise["type"]> = new Set([
  "multiple_choice",
  "choice",
  "match_pairs",
]);

function sentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/**
 * Correct / incorrect feedback (LES-003). Replaces the action bar after "Check"; focuses
 * "Continue" on mount and announces its content through a polite live region.
 * Design v2 (LES-021, screen 5): a red- or green-tint bottom sheet with an icon in a white
 * circle, a display-font heading, an uppercase "Correct answer" eyebrow and a 3D
 * red / green "Continue". Colour is never the only signal (icon + heading text).
 */
export function FeedbackPanel({
  result,
  exercise,
  learningLanguage,
  knownLanguage = learningLanguage,
  onContinue,
  random,
}: FeedbackPanelProps) {
  const headingId = useId();
  const continueRef = useRef<HTMLButtonElement>(null);
  const correct = result.outcome !== "incorrect";
  const [heading] = useState(() => (correct ? pickCorrectHeading(random) : INCORRECT_HEADING));
  const liveRef = useRef<HTMLSpanElement>(null);

  // Always announced; shown only where it is not already on screen (DES-003 3.15).
  const announcedAnswer = !correct && result.correctAnswer ? result.correctAnswer : null;
  const correctAnswer =
    announcedAnswer && !ANSWER_ON_SCREEN.has(exercise.type) ? announcedAnswer : null;
  const answerLang = correctAnswerLanguage(exercise, learningLanguage, knownLanguage);
  // Listen: the played sentence; after a wrong answer it is the "Correct answer" already.
  const heard = exercise.type === "listen" && correct ? (exercise.answers[0] ?? null) : null;
  // LES-015 AC 4: a correct cloze still shows the full sentence it completed.
  const completed =
    correct && exercise.type === "cloze"
      ? (result.correctAnswer ?? clozeCorrectSentence(exercise))
      : null;

  // TELC-001: transcript of a listening item, model answer of a task, explanation of any.
  const transcript = exercise.type === "listening" ? exercise.transcript : null;
  const modelAnswer = exercise.type === "task" ? exercise.modelAnswer : null;
  const explanation = exercise.explanation ?? null;
  const ungraded = isUngradedExerciseType(exercise.type);
  const shownHeading = ungraded ? "Model answer" : heading;

  const parts = [ungraded ? shownHeading : correct ? heading : sentence(heading)];
  if (completed) parts.push(sentence(completed));
  if (announcedAnswer) parts.push(`Correct answer: ${sentence(announcedAnswer)}`);
  if (heard) parts.push(`You heard: ${sentence(heard)}`);
  if (explanation) parts.push(richTextToPlain(explanation));
  const message = parts.join(" ");

  useEffect(() => {
    // DES-003: no focus ring when the Check was tapped; keyboard users still see it.
    focusForModality(continueRef.current);
    // Written after mount (not rendered with the region) so screen readers announce it.
    if (liveRef.current) liveRef.current.textContent = message;
    // The panel remounts for every check; announce once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tone = correct ? "text-success-fg" : "text-danger-fg";

  return (
    <section
      aria-labelledby={headingId}
      data-testid="feedback-panel"
      data-outcome={correct ? "correct" : "incorrect"}
      className={cn(
        modelAnswer || transcript || explanation ? "max-h-[70dvh]" : "max-h-[50dvh]",
        "overflow-y-auto rounded-t-banner px-4 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-fg sm:px-6",
        // DES-003 3.14: slides up in 220 ms; the token turns it into a fade under reduced motion.
        "animate-sheet-up",
        correct ? "bg-success-soft" : "bg-danger-soft",
      )}
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3.5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            data-testid="feedback-icon"
            className={cn(
              "inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-surface",
              correct ? "text-success" : "text-danger",
            )}
          >
            {correct ? (
              <CheckIcon size={24} strokeWidth={3} />
            ) : (
              <CrossIcon size={22} strokeWidth={3} />
            )}
          </span>
          <h2
            id={headingId}
            className={cn("min-w-0 flex-1 font-display text-heading font-extrabold", tone)}
          >
            {shownHeading}
          </h2>
          <Lumi pose={correct ? "happy" : "idle"} size="sm" />
        </div>

        {completed && (
          <p
            lang={answerLang}
            className="text-[1.0625rem] font-bold break-words text-fg hyphens-auto"
          >
            {completed}
          </p>
        )}

        {correctAnswer && (
          <p className="flex flex-col gap-0.5 break-words">
            <span className={cn("eyebrow", tone)}>Correct answer</span>{" "}
            <strong lang={answerLang} className="text-body-lg font-semibold text-fg hyphens-auto">
              {correctAnswer}
            </strong>
          </p>
        )}

        {heard && (
          <p className="flex flex-col gap-0.5 break-words">
            <span className={cn("eyebrow", tone)}>You heard</span>{" "}
            <span lang={learningLanguage} className="text-body-lg font-semibold text-fg">
              {heard}
            </span>
          </p>
        )}

        {modelAnswer && (
          <RichText
            text={modelAnswer}
            lang={learningLanguage}
            className="rounded-control bg-surface p-3 text-fg"
          />
        )}

        {transcript && (
          <div className="flex flex-col gap-1">
            <span className={cn("eyebrow", tone)}>Transcript</span>
            <RichText
              text={transcript}
              lang={learningLanguage}
              className="rounded-control bg-surface p-3 text-fg"
            />
          </div>
        )}

        {explanation && (
          <div className="flex flex-col gap-1" data-testid="feedback-explanation">
            <span className={cn("eyebrow", tone)}>Explanation</span>
            <RichText text={explanation} lang={knownLanguage} className="text-body text-fg" />
          </div>
        )}

        {/* Same as VisuallyHidden, which doesn't take a ref. */}
        <span
          ref={liveRef}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
          data-testid="feedback-announcement"
        />

        <Button
          ref={continueRef}
          variant={correct ? "success" : "danger"}
          size="lg"
          fullWidth
          onClick={onContinue}
        >
          Continue
        </Button>
      </div>
    </section>
  );
}
