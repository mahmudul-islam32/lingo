import type { Ref } from "react";
import type { Course, Slug } from "@/contracts";
import { Button, Skeleton, VisuallyHidden, cn } from "@/components/ui";
import { RadioCardGroup } from "../../_shell/RadioCardGroup";
import { badgeToneClasses, courseLabel, speakersCaption } from "../course-labels";
import { StepLayout } from "./StepLayout";

export const COURSE_HEADING = "What do you want to learn?";
export const NO_COURSES_TEXT = "No courses are available right now.";
export const MORE_LANGUAGES_TEXT = "More languages coming soon";
export const COURSE_EYEBROW = "I want to learn";
export const COURSE_BUBBLE = "Which course?";

/*
 * DES-006 6.O8 (CTO review): the purpose line uses the `text-label` size (13 px; weight and
 * tracking reset to the body's) with the body's 22 px line height, so the card height is
 * unchanged. The 211 px text column at 375 px then fits the longest line, "All 310 official
 * test questions", in Inter (175 px) and in CI's wider DejaVu Sans fallback (188 px), which
 * wrapped it at 15 px (217 px). Type-scale token only (FIX-022). A wider font still only
 * wraps the line.
 */
const PURPOSE_LINE = "text-label font-normal tracking-normal leading-[1.375rem]";

/** 40 × 40 course badge (DES-006 6.O9): decorative, mixed case kept ("LiD"). */
function CourseBadge({ course }: { course: Course }) {
  const label = courseLabel(course);
  return (
    <span
      data-testid="course-badge"
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-chip text-label font-extrabold normal-case",
        badgeToneClasses(label.tone),
      )}
    >
      {label.badge}
    </span>
  );
}

export type CoursesState =
  { status: "loading" } | { status: "ready"; courses: Course[] } | { status: "error" };

export interface CourseStepProps {
  headingId: string;
  headingRef: Ref<HTMLHeadingElement>;
  courses: CoursesState;
  selected: Slug | null;
  onSelect: (courseId: Slug) => void;
  onRetry: () => void;
  onBack: () => void;
  /** Number of steps in this run (PLT-025: 4 with the start level step). */
  total: number;
  /** Reached with Continue / Get started (its progress segment grows in). */
  forward?: boolean;
  onContinue: () => void;
}

/**
 * Step 2 (DES-006 6.O8–6.O10, CON-006 §3): "I want to learn", "For English speakers" once,
 * and one OptionCard per available course with its badge ("DE", "B1", "LiD"), title (the
 * radio's name) and purpose line (its description; none for a course without copy).
 */
export function CourseStep({
  headingId,
  headingRef,
  courses,
  selected,
  onSelect,
  onRetry,
  onBack,
  total,
  forward = false,
  onContinue,
}: CourseStepProps) {
  const available = courses.status === "ready" ? courses.courses : [];
  const canContinue = available.some((c) => c.id === selected);

  return (
    <StepLayout
      headingId={headingId}
      headingRef={headingRef}
      title={COURSE_HEADING}
      step={2}
      total={total}
      forward={forward}
      onBack={onBack}
      bubble={COURSE_BUBBLE}
      eyebrow={COURSE_EYEBROW}
      caption={available[0] ? speakersCaption(available[0].knownLanguage) : undefined}
      footer={
        <Button variant="primary" size="lg" fullWidth disabled={!canContinue} onClick={onContinue}>
          Continue
        </Button>
      }
    >
      {courses.status === "loading" ? (
        <div role="status" className="flex flex-col gap-3">
          <VisuallyHidden>Loading courses</VisuallyHidden>
          <Skeleton shape="rect" className="h-18 rounded-card" />
          <Skeleton shape="rect" className="h-18 rounded-card" />
        </div>
      ) : available.length === 0 ? (
        <div className="flex flex-col items-start gap-4">
          <p>{NO_COURSES_TEXT}</p>
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : (
        <RadioCardGroup
          labelledBy={headingId}
          options={available.map((course) => {
            const purpose = courseLabel(course).purpose;
            return {
              value: course.id,
              label: course.title,
              ...(purpose ? { description: purpose, descriptionClassName: PURPOSE_LINE } : {}),
              leading: <CourseBadge course={course} />,
            };
          })}
          value={selected}
          onChange={onSelect}
          footer={<p className="text-body text-fg-muted">{MORE_LANGUAGES_TEXT}</p>}
        />
      )}
    </StepLayout>
  );
}
