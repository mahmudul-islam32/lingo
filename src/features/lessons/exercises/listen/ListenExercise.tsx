"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Button, Lumi, SpeakerIcon, cn } from "@/components/ui";
import { CONTENT_RULES } from "@/contracts";
import { getDefaultListenAudio, type ListenAudio } from "../../audio/listen-audio";
import { useAudioPlayback } from "../../audio/use-audio-playback";
import type { ExerciseComponentProps } from "../types";
import { WordBank } from "../word-bank/WordBank";

export type ListenExerciseProps = ExerciseComponentProps<"listen"> & {
  /** Audio + speech adapter (tests inject mocks). Not part of the shared props. */
  audio?: ListenAudio;
  /** Random source for the tile shuffle (tests only). */
  random?: () => number;
};

/** Audio-unavailable state copy (DES-003 3.13). */
export const AUDIO_UNAVAILABLE_TITLE = "Can\u2019t play audio right now";
export const AUDIO_UNAVAILABLE_BODY = "Skip this one \u2014 it won\u2019t cost a heart.";
/** Footer action that replaces "Check" while the audio is unavailable. */
export const SKIP_LABEL = "Skip";

/** "0.7×" from the constant, never a literal (LES-007 notes). */
const SLOW_BADGE = `${CONTENT_RULES.slowPlaybackRate}×`;

/**
 * LES-007: hear a learning-language sentence (normal or slow) and build it with tiles.
 * The sentence itself is never rendered here; the feedback panel shows `answers[0]`.
 */
export function ListenExercise({
  exercise,
  learningLanguage,
  headingId,
  disabled,
  onAnswerChange,
  onSkip,
  onFooterActionChange,
  audio: injectedAudio,
  random,
}: ListenExerciseProps) {
  // Fixed for the component's lifetime (the player remounts on each presentation).
  const [audio] = useState(() => injectedAudio ?? getDefaultListenAudio());
  const { status, play } = useAudioPlayback({
    clip: exercise.audio,
    transcript: exercise.answers[0] ?? "",
    lang: learningLanguage,
    audio,
  });
  const unavailable = status === "unavailable";

  // No audio at all: the answer can't be checked, so "Check" becomes "Skip" (DES-003 3.13;
  // skipping costs no heart and is not a mistake).
  const reportUnavailable = useEffectEvent(() => {
    onAnswerChange(null);
    onFooterActionChange?.({ label: SKIP_LABEL, onPress: () => onSkip("audio_unavailable") });
  });
  useEffect(() => {
    if (unavailable) reportUnavailable();
  }, [unavailable]);

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
      <h2 id={headingId} tabIndex={-1} className="font-display text-heading text-fg outline-none">
        Tap what you hear
      </h2>

      {unavailable ? (
        // DES-003 3.13: controls, answer line and bank are hidden; the footer has "Skip".
        <div
          role="status"
          data-testid="audio-unavailable"
          className="my-auto flex flex-col items-center gap-2 py-6 text-center"
        >
          <span className="flex size-32 items-center justify-center rounded-full bg-surface-raised">
            <Lumi pose="ember" size="md" />
          </span>
          <h3 className="mt-2 font-display text-heading text-fg">{AUDIO_UNAVAILABLE_TITLE}</h3>
          <p className="max-w-70 text-body text-fg-muted">{AUDIO_UNAVAILABLE_BODY}</p>
        </div>
      ) : (
        <>
          <div className="flex items-end justify-center gap-3">
            <Button
              variant="soft"
              size="lg"
              aria-label="Play audio"
              loading={status === "loading"}
              disabled={disabled}
              onClick={() => play("normal")}
              className="size-24 rounded-[1.5rem] px-0"
            >
              <SpeakerIcon
                size={40}
                strokeWidth={2.5}
                className={cn(status === "playing" && "motion-safe:animate-pulse")}
              />
            </Button>
            <Button
              variant="soft"
              size="lg"
              // WCAG 2.5.3: the name contains the visible text ("0.7×").
              aria-label={`Play slowly ${SLOW_BADGE}`}
              disabled={disabled}
              onClick={() => play("slow")}
              className="size-14 min-w-14 rounded-tile px-0 font-num text-body font-bold"
            >
              {SLOW_BADGE}
            </Button>
          </div>

          <WordBank
            tiles={exercise.tiles}
            tileLang={learningLanguage}
            disabled={disabled}
            random={random}
            onChange={(tiles) => onAnswerChange(tiles.length ? { type: "listen", tiles } : null)}
          />
        </>
      )}
    </div>
  );
}
