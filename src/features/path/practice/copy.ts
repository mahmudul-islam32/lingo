/** Learner-facing text of the Practice tab (GAM-012 AC6–AC9, PD-065). */
export const PRACTICE_TITLE = "Practice";
export const PRACTICE_INTRO_TEXT =
  "Practise a finished lesson. It's free, and correct answers earn hearts.";
export const PRACTICE_EMPTY_TEXT = "Finish your first lesson to practise it here.";
export const GO_TO_LEARN_TEXT = "Go to Learn";
export const PRACTISE_ACTION_TEXT = "Practise";
export const PRACTICE_LOADING_TEXT = "Loading your finished lessons";
export const PRACTICE_ERROR_TEXT = "We couldn't load your finished lessons.";
export const PRACTICE_RETRY_TEXT = "Try again";

/** Accessible name of a row's action: starts with the visible "Practise" (WCAG 2.5.3). */
export function practiseLessonName(title: string): string {
  return `${PRACTISE_ACTION_TEXT} ${title}`;
}

/** Label of a unit's list on Practice: "Unit 1 · Hello!" (DES-005). */
export function practiceUnitLabel(unitNumber: number, title: string): string {
  return `Unit ${unitNumber} · ${title}`;
}

/** Practice "Review" row (GAM-015; DES-005: a `ListRow`, PRD §8.3 tone). */
export const REVIEW_CARD_TITLE = "Review";
export const REVIEW_HREF = "/review";
export const REVIEW_CAUGHT_UP_TEXT = "All caught up";
export const REVIEW_LOADING_TEXT = "Loading your review";
/** Words the row never uses (AC12), matched as whole words, case insensitive. */
export const REVIEW_BANNED_WORDS = ["exam", "test", "pass", "failed", "weak", "behind"] as const;

/** "3 to review" (DES-005). */
export function reviewDueText(dueCount: number): string {
  return `${dueCount} to review`;
}

/** Empty Practice for a new learner (DES-005 5.03). */
export const PRACTICE_EMPTY_TITLE = "No lessons to practise yet";
