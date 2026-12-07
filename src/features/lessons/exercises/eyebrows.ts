import type { Exercise, ExerciseType } from "@/contracts";

/**
 * Uppercase eyebrow label above each exercise prompt (design v2 "NEW WORD" style, LES-021;
 * v3 copy DES-003). Says what the learner does, never the widget name; plain English UI text
 * (never content), so it needs no `lang`. `null` = no eyebrow (match pairs: the heading
 * "Match the pairs" already says it). Exam types are unchanged.
 */
export const EXERCISE_EYEBROWS: Record<ExerciseType, string | null> = {
  multiple_choice: "New word",
  word_bank_translate: "Translate",
  match_pairs: null,
  listen: "Listen",
  speak: "Speak",
  cloze: "Fill the gap",
  choice: "Question",
  listening: "Listening",
  task: "Your turn",
  explain: "Learn",
};

/**
 * Eyebrow for one exercise (TELC-001): a `choice` with a passage is "Reading", a `task`
 * names its skill. Other types use `EXERCISE_EYEBROWS`.
 */
export function exerciseEyebrow(exercise: Exercise): string | null {
  if (exercise.type === "choice" && exercise.passage) return "Reading";
  if (exercise.type === "task") return exercise.skill === "writing" ? "Writing" : "Speaking";
  return EXERCISE_EYEBROWS[exercise.type];
}
