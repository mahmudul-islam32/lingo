/**
 * Course chip of the Learn top bar (GAM-012 AC1, screen 2): the learning language's code,
 * "DE" for `en-de`. Pure. Course ids are `<known>-<learning>` (PD-030, ADR-008), so the
 * code is the part after the last "-"; an id without one shows its first two letters.
 */
import type { Slug } from "@/contracts";

export interface CourseChip {
  /** Visible code, upper case: "DE". */
  code: string;
  /** Screen-reader text: "Course: German" (or "Course: DE" when the language is unknown). */
  label: string;
}

/** Learning-language tag of a course id: `en-de` → `de`. */
export function courseLanguageOf(courseId: Slug): string {
  const dash = courseId.lastIndexOf("-");
  return (dash === -1 ? courseId.slice(0, 2) : courseId.slice(dash + 1)).toLowerCase();
}

/** English name of a language tag ("de" → "German"), or `null` if the runtime can't name it. */
export function languageName(tag: string): string | null {
  try {
    const name = new Intl.DisplayNames(["en"], { type: "language", fallback: "none" }).of(tag);
    return name ?? null;
  } catch {
    return null;
  }
}

/** What the chip and the path need of a course (no extra request: from the course query). */
export interface CourseNaming {
  title: string;
  learningLanguage: string;
}

/**
 * GAM-017 / PD-100 "special course": its title differs from the English name of its
 * learning language ("telc B1 Exam Prep", "Einbürgerungstest" vs "German"). Data-driven,
 * no course IDs. A language the runtime can't name compares against the code.
 */
export function isSpecialCourse(course: CourseNaming): boolean {
  const language = languageName(course.learningLanguage) ?? course.learningLanguage;
  return course.title.trim().toLowerCase() !== language.toLowerCase();
}

/**
 * The course title to show before "Unit n" on special courses (PD-100 #2), else `null`.
 */
export function courseEyebrowPrefix(course: CourseNaming | null | undefined): string | null {
  if (!course || typeof course.title !== "string" || !course.title.trim()) return null;
  return isSpecialCourse(course) ? course.title.trim() : null;
}

/**
 * Course chip: visible code from the course id ("DE"); name "Course: <course title>" once
 * the course is loaded (PD-100 #3), "Course: <language>" before that or on a load error.
 */
export function courseChip(courseId: Slug, course?: CourseNaming | null): CourseChip {
  const tag = courseLanguageOf(courseId);
  const code = tag.toUpperCase();
  // Defensive: partial course objects (fixtures, older caches) may lack a title.
  const title = typeof course?.title === "string" ? course.title.trim() : "";
  return { code, label: `Course: ${title || (languageName(tag) ?? code)}` };
}
