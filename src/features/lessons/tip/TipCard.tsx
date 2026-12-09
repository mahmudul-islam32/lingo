"use client";

import type { LanguageCode } from "@/contracts";
import type { Ref } from "react";
import { Button, Card, Lumi, cn } from "@/components/ui";
import { LESSON_FOOTER_CLASS } from "../player/footer";

export interface TipCardProps {
  /** The lesson's `tip` (≤ 280 characters, contract limit). */
  tip: string;
  /** Course `knownLanguage`: the tip is written in it (LES-013 AC5). */
  knownLanguage: LanguageCode;
  /** Id of the tip text, used by the "Start" button's `aria-describedby`. */
  textId: string;
  headingId: string;
}

/**
 * Lesson tip card (LES-013): Lumi (static idle pose, PD-016), a heading and the tip text
 * on an indigo-tint card without border (DES-003 3.21).
 * Not an exercise: it lives in the player's scrolling area, the "Start" button sits in
 * the sticky bottom bar (`TipStartBar`) so it never scrolls off screen (AC4).
 * German words inside the tip are not tagged separately (ticket out of scope).
 */
export function TipCard({ tip, knownLanguage, textId, headingId }: TipCardProps) {
  return (
    <section
      aria-labelledby={headingId}
      data-testid="tip-card"
      className="mx-auto w-full max-w-2xl px-4 pt-6 pb-6 motion-safe:animate-slide-up sm:px-6"
    >
      <Card
        tone="tint"
        padding="none"
        className="flex flex-col items-center gap-2 rounded-banner px-5 py-6 text-center"
      >
        <Lumi pose="idle" size="md" />
        <p aria-hidden="true" className="eyebrow mt-2 text-primary-fg">
          Before you start
        </p>
        <h2 id={headingId} className="font-display text-heading">
          Tip
        </h2>
        <p id={textId} lang={knownLanguage} className="mt-1 text-left text-body-lg text-pretty">
          {tip}
        </p>
      </Card>
    </section>
  );
}

export interface TipStartBarProps {
  onStart: () => void;
  /** Id of the tip text (read as the button's description). */
  describedBy: string;
  startRef: Ref<HTMLButtonElement>;
}

/** Bottom bar with "Start", same placement and size as the player's "Check" bar. */
export function TipStartBar({ onStart, describedBy, startRef }: TipStartBarProps) {
  return (
    <div className={cn("sticky bottom-0 z-10 shrink-0", LESSON_FOOTER_CLASS)}>
      <div className="mx-auto w-full max-w-2xl">
        <Button
          ref={startRef}
          variant="primary"
          size="lg"
          fullWidth
          aria-describedby={describedBy}
          onClick={onStart}
        >
          Start
        </Button>
      </div>
    </div>
  );
}
