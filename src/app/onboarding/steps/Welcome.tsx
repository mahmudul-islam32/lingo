import type { Ref } from "react";
import type { Slug } from "@/contracts";
import { Button, Lumi, cn } from "@/components/ui";
import { APP_NAME } from "../../_shell/app-name";
import { DEFAULT_COURSE_ID, useCourse } from "@/lib/content";
import { languageName } from "../course-labels";

/** "Learn German in five minutes a day.": the language name comes from the course data. */
export function welcomeHeading(language: string): string {
  return `Learn ${language} in five minutes a day.`;
}

/** Shown until the default course is read (or if it can't be read). Names no language. */
export const WELCOME_FALLBACK_HEADING = "Learn a language in five minutes a day.";

export const WELCOME_SUBLINE = "Bite-size lessons, a daily streak, and Lumi to light the way.";

export interface WelcomeProps {
  headingId: string;
  headingRef: Ref<HTMLHeadingElement>;
  onStart: () => void;
  /** Course whose language the heading names (PLT-024 AC 3). Default `DEFAULT_COURSE_ID`. */
  courseId?: Slug;
}

/**
 * Step 1 (DES-006 6.O1–6.O4, CON-006 §1): the Polyglow wordmark row (never the design's
 * "parla" logo, PD-066 §8), a decorative hero (Lumi `celebrating` on a halo, two gentle
 * float cycles, none under reduced motion), the display headline (the step's `h1`,
 * left-aligned), the subline and "Get started". No numbers, ratings or learner counts.
 * No "I already have an account" link until accounts exist (PD-011, PLT-018).
 * The heading names the learning language of the default course (PLT-024 AC 3), read
 * from the bundled course data with `useCourse`, never hard-coded; a static fallback
 * that names no language is shown while it loads.
 */
export function Welcome({
  headingId,
  headingRef,
  onStart,
  courseId = DEFAULT_COURSE_ID,
}: WelcomeProps) {
  const course = useCourse(courseId);
  const title = course.data
    ? welcomeHeading(languageName(course.data.learningLanguage))
    : WELCOME_FALLBACK_HEADING;

  return (
    <div className="flex flex-1 flex-col motion-safe:animate-fade-in">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 pt-6" data-testid="wordmark">
        <Lumi pose="happy" size="sm" />
        <span className="font-display text-heading font-extrabold">{APP_NAME}</span>
      </div>
      <div
        aria-hidden="true"
        data-testid="welcome-hero"
        className="flex flex-1 items-center justify-center py-5"
      >
        <div
          className={cn(
            "flex size-48 shrink-0 items-center justify-center rounded-full bg-primary-tint",
            // Short screens (375 × 667) and 200 % zoom: 128 px halo, 112 px Lumi.
            "[@media(max-height:700px)]:size-32 max-[239px]:size-32",
          )}
        >
          <Lumi
            pose="celebrating"
            size="lg"
            className={cn(
              "[@media(max-height:700px)]:size-28 max-[239px]:size-28",
              // Two float cycles of 2 s, then still; none under reduced motion.
              "motion-safe:animate-[onboarding-float_2s_ease-in-out_2]",
            )}
          />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h1
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-display text-balance outline-none"
        >
          {title}
        </h1>
        <p className="text-body-lg text-fg-muted">{WELCOME_SUBLINE}</p>
      </div>
      <div className="pt-8 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <Button variant="primary" size="lg" fullWidth onClick={onStart}>
          Get started
        </Button>
      </div>
    </div>
  );
}
