import type { Course, LanguageCode, Slug } from "@/contracts";

/** English name of a language code, e.g. `en` → "English" (falls back to the code). */
export function languageName(code: LanguageCode): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Section caption above the course cards, once (CON-006 3.3): "For English speakers". */
export function speakersCaption(knownLanguage: LanguageCode): string {
  return `For ${languageName(knownLanguage)} speakers`;
}

/** Badge colours (DES-006 6.O9); all AA on their background (tokens.test.ts). */
const BADGE_TONES = {
  glow: "bg-glow-100 text-glow-800",
  indigo: "bg-primary-soft text-primary-fg",
  pink: "bg-pink-soft text-pink-fg",
  coral: "bg-accent-soft text-accent-fg",
} as const;

export type CourseBadgeTone = keyof typeof BADGE_TONES;

export interface CourseLabel {
  /** Badge text, max 3 characters, mixed case kept ("LiD"). */
  badge: string;
  tone: CourseBadgeTone;
  /** One-line purpose under the title (CON-006 3.5); `null` = none. */
  purpose: string | null;
}

/**
 * Onboarding copy per course id (CON-006 §3, PD-092 #4, PD-101 #2 and #6): the copy lives
 * here, not in the course contract. A course without a row gets its language code in
 * indigo and no purpose line (`courseLabel`).
 */
export const COURSE_LABELS: Readonly<Record<Slug, CourseLabel>> = {
  "en-de": { badge: "DE", tone: "glow", purpose: "German for everyday life" },
  "telc-b1-en-de": { badge: "B1", tone: "indigo", purpose: "Build up to the B1 exam" },
  "einbuergerung-en-de": {
    badge: "LiD",
    tone: "pink",
    purpose: "All 310 official test questions",
  },
  "en-es": { badge: "ES", tone: "coral", purpose: "Spanish basics for beginners" },
};

/** Course code, e.g. `de` → "DE" (the fallback badge). */
export function courseCode(course: Pick<Course, "learningLanguage">): string {
  return course.learningLanguage.slice(0, 2).toUpperCase();
}

/** The course's badge, tone and purpose line, with the unknown-course fallback. */
export function courseLabel(course: Pick<Course, "id" | "learningLanguage">): CourseLabel {
  return COURSE_LABELS[course.id] ?? { badge: courseCode(course), tone: "indigo", purpose: null };
}

/** Tailwind classes of a badge tone. */
export function badgeToneClasses(tone: CourseBadgeTone): string {
  return BADGE_TONES[tone];
}
