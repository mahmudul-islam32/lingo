/** Learner-facing text of the "Life in Germany" topics (GAM-016, PD-086). */
import type { CefrLevel } from "@/contracts";
import type { TopicLessonState } from "../rules";

export const TOPICS_HREF = "/topics";
export const PRACTICE_HREF = "/practice";
export const TOPICS_TITLE = "Life in Germany";
/** Practice card line (AC1). */
export const TOPICS_CARD_LINE = "Lessons for everyday situations";
/** Screen intro (AC3). */
export const TOPICS_INTRO_TEXT =
  "Lessons for everyday situations. Locked lessons open as you move along your path.";
export const TOPICS_BACK_TEXT = "Back";
export const TOPICS_LOADING_TEXT = "Loading the topics";
export const TOPICS_ERROR_TEXT = "We couldn't load the topics.";
export const TOPICS_RETRY_TEXT = "Try again";
export const TOPICS_EMPTY_TEXT = "There are no topics for this course yet.";
export const TOPICS_EMPTY_BACK_TEXT = "Back to Practice";

/** "7 topics" / "1 topic". */
export function topicCountText(count: number): string {
  return count === 1 ? "1 topic" : `${count} topics`;
}

/**
 * Accessible name of the Practice card (AC1), from its visible text with sr-only commas:
 * "Life in Germany, Lessons for everyday situations, 7 topics" (WCAG 2.5.3).
 */
export function topicsCardName(count: number): string {
  return `${TOPICS_TITLE}, ${TOPICS_CARD_LINE}, ${topicCountText(count)}`;
}

/** "3 of 7 done" (AC4). */
export function topicProgressText(done: number, total: number): string {
  return `${done} of ${total} done`;
}

/** Visible state label (AC5). */
export const TOPIC_STATE_TEXT: Record<TopicLessonState, string> = {
  done: "Done",
  up_next: "Up next",
  open: "Open",
  locked: "Locked",
};

/** "A1 · Unit 11", or "Unit 3" for a course without levels (AC5). */
export function topicLessonMeta(level: CefrLevel | null, unitNumber: number): string {
  return level ? `${level} · Unit ${unitNumber}` : `Unit ${unitNumber}`;
}

/**
 * Accessible name of a lesson row (AC8), from its visible text with sr-only commas:
 * "<title>, A2 · Unit 12, Locked" (WCAG 2.5.3: the name is the visible text).
 */
export function topicLessonName(
  title: string,
  level: CefrLevel | null,
  unitNumber: number,
  state: TopicLessonState,
): string {
  return `${title}, ${topicLessonMeta(level, unitNumber)}, ${TOPIC_STATE_TEXT[state]}`;
}
