"use client";

import { useState } from "react";
import { IconButton, SpeakerIcon, cn } from "@/components/ui";
import type { LanguageCode } from "@/contracts";
import { getDefaultListenAudio } from "../../audio/listen-audio";
import type { SpeechFallback } from "../../audio/speech-fallback";
import { usePromptSpeech } from "../../audio/use-prompt-speech";
import { readableLanguageName } from "../language-name";
import type { ExerciseComponentProps } from "../types";
import { WordBank } from "../word-bank/WordBank";

export type WordBankTranslateExerciseProps = ExerciseComponentProps<"word_bank_translate"> & {
  /** Random source for the tile shuffle (tests only; not part of the shared props). */
  random?: () => number;
  /** Speech synthesis for the prompt speaker (tests inject a fake). Not a shared prop. */
  speech?: SpeechFallback;
};

/** Heading when the answer language has no readable name (PD-096 §3). */
export const TRANSLATE_HEADING_FALLBACK = "Translate this sentence";

/**
 * "Write this in German" (DES-003 mock-up, PD-096): the target language of the answer. A raw
 * code never shows: without a readable name it is "Translate this sentence".
 */
export function translateHeading(answerLang: LanguageCode): string {
  const name = readableLanguageName(answerLang);
  return name ? `Write this in ${name}` : TRANSLATE_HEADING_FALLBACK;
}

/** Accessible name of the prompt speaker button. */
export const PROMPT_SPEAKER_LABEL = "Listen to the sentence";

/**
 * LES-005: translate the prompt by tapping word tiles. Works in both directions:
 * `to_learning` = prompt in the known language, tiles in the learning language;
 * `to_known` = the reverse.
 *
 * Design v2 (LES-021, screen 4) / v3 (DES-003): the prompt sits in a speech bubble; a soft
 * 44 px speaker on its left reads it aloud, only for a learning-language prompt
 * (`to_known`) and only when the device has a voice for it.
 * The heading keeps instruction + prompt as its name; the speaker is placed beside the
 * bubble with a CSS subgrid so it stays outside the heading.
 */
export function WordBankTranslateExercise({
  exercise,
  learningLanguage,
  knownLanguage,
  headingId,
  disabled,
  onAnswerChange,
  random,
  speech: injectedSpeech,
}: WordBankTranslateExerciseProps) {
  const toLearning = exercise.direction === "to_learning";
  const promptLang = toLearning ? knownLanguage : learningLanguage;
  const tileLang = toLearning ? learningLanguage : knownLanguage;
  const [speech] = useState(() => injectedSpeech ?? getDefaultListenAudio().speech);
  const promptSpeech = usePromptSpeech(exercise.prompt, promptLang, speech);
  // DES-003 3.09 (PD-067): a speaker only for prompts in the learning language.
  const showSpeaker = promptSpeech.available && !toLearning;

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div
        className={cn(
          "grid min-w-0 gap-x-3 gap-y-5",
          showSpeaker ? "grid-cols-[auto_minmax(0,1fr)]" : "grid-cols-1",
        )}
      >
        <h2
          id={headingId}
          tabIndex={-1}
          className={cn(
            "grid min-w-0 grid-cols-subgrid grid-rows-subgrid gap-y-5 outline-none",
            showSpeaker ? "col-span-2 row-span-2" : "row-span-2",
          )}
        >
          <span className={cn("font-display text-heading text-fg", showSpeaker && "col-span-2")}>
            {translateHeading(tileLang)}
          </span>
          <span
            lang={promptLang}
            data-testid="prompt-bubble"
            className={cn(
              "max-w-full min-w-0 justify-self-start rounded-[0.25rem_1.125rem_1.125rem_1.125rem] border-2 border-border bg-surface",
              "px-4 py-3 font-body text-body-lg font-medium break-words text-fg hyphens-auto",
              showSpeaker && "col-start-2",
            )}
          >
            {exercise.prompt}
          </span>
        </h2>
        {showSpeaker && (
          <IconButton
            label={PROMPT_SPEAKER_LABEL}
            icon={<SpeakerIcon size={22} />}
            variant="soft"
            size="md"
            onClick={promptSpeech.speak}
            className="col-start-1 row-start-2 self-start"
          />
        )}
      </div>
      <WordBank
        tiles={exercise.tiles}
        tileLang={tileLang}
        disabled={disabled}
        random={random}
        onChange={(tiles) =>
          onAnswerChange(tiles.length ? { type: "word_bank_translate", tiles } : null)
        }
      />
    </div>
  );
}
