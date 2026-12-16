"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { GAME_CONFIG, type Slug } from "@/contracts";
import {
  Button,
  Card,
  EmptyState,
  HeartIcon,
  ListGroup,
  ListRow,
  Lumi,
  PageHeader,
  Skeleton,
  VisuallyHidden,
  cn,
  linkButtonClassName,
} from "@/components/ui";
import {
  progressQuery,
  useActiveCourseId,
  useHearts,
  useReviewQueue,
  useUserProgress,
  type UseProgressOptions,
} from "@/features/gamification";
import { useContentRepository } from "@/lib/content";
import { courseQuery } from "../data/course-query";
import { buildPracticeList, lessonHref, type PracticeUnitGroup } from "../rules";
import { TopicsRow } from "../topics/TopicsCard";
import { useCourseTopics } from "../topics/use-topics";
import { ReviewRow, hasReviewRow } from "./ReviewCard";
import {
  GO_TO_LEARN_TEXT,
  PRACTICE_EMPTY_TEXT,
  PRACTICE_EMPTY_TITLE,
  PRACTICE_ERROR_TEXT,
  PRACTICE_INTRO_TEXT,
  PRACTICE_LOADING_TEXT,
  PRACTICE_RETRY_TEXT,
  PRACTICE_TITLE,
  PRACTISE_ACTION_TEXT,
  practiceUnitLabel,
  practiseLessonName,
} from "./copy";

const NO_COMPLETED: readonly Slug[] = [];

export type PracticeScreenProps = UseProgressOptions;

/**
 * Hearts stat in the header's trailing slot (DES-005 5.02): the same look as the Learn top
 * bar (heart 20 px + `text-body-lg font-bold tabular-nums text-heart-fg`), no chip.
 */
function HeartsStat({ current, max }: { current: number; max: number }) {
  return (
    <span
      role="img"
      aria-label={`Hearts: ${current} of ${max}`}
      data-testid="practice-hearts"
      className="inline-flex items-center gap-1 text-body-lg leading-none font-bold text-heart-fg tabular-nums"
    >
      <HeartIcon filled={current > 0} size="md" className="size-5" />
      <span aria-hidden="true">{current}</span>
    </span>
  );
}

function PracticeSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-3" data-testid="practice-skeleton">
      <VisuallyHidden>{PRACTICE_LOADING_TEXT}</VisuallyHidden>
      <Skeleton shape="rect" className="h-5 w-40" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} shape="rect" className="h-18 rounded-card" />
      ))}
    </div>
  );
}

/** 40 px lesson number tile (decorative: the row title names the lesson). */
function NumberTile({ number }: { number: number }) {
  return (
    <span className="inline-flex size-10 items-center justify-center rounded-chip bg-primary-soft font-extrabold text-primary-fg tabular-nums">
      {number}
    </span>
  );
}

/**
 * One unit (DES-005 5.06): a `ListGroup` labelled "Unit 1 · Hello!" with a static row per
 * finished lesson: number tile, title only (FIX-021: hyphenates long German words), and a
 * "Practise" link named per lesson. Narrow cards (200 % zoom) wrap the link onto its own
 * line (`ListRow`'s container rule, DES-009 9.18).
 */
function UnitGroup({ group }: { group: PracticeUnitGroup }) {
  return (
    <ListGroup label={practiceUnitLabel(group.unitNumber, group.unit.title)} className="mt-2">
      {group.lessons.map(({ lesson, lessonNumber }) => (
        <ListRow
          key={lesson.id}
          title={<span className="wrap-break-word hyphens-auto">{lesson.title}</span>}
          leading={<NumberTile number={lessonNumber} />}
          trailing={
            <Link
              href={lessonHref(lesson.id)}
              aria-label={practiseLessonName(lesson.title)}
              data-lesson={lesson.id}
              className={cn(linkButtonClassName("soft", "md"), "min-h-11 px-3.5 text-body")}
            >
              {PRACTISE_ACTION_TEXT}
            </Link>
          }
        />
      ))}
    </ListGroup>
  );
}

/**
 * Practice tab (GAM-012 AC6–AC9; PD-065, PD-066 §5): the learner's finished lessons of the
 * active course, grouped by unit, most recent first, each with a "Practise" link to
 * `/lesson/<id>`. The lesson route starts a completed lesson as practice (free, allowed
 * at 0 hearts, correct answers earn hearts), so the link is the same as on the path.
 * DES-005: `PageHeader` with the hearts stat; one `ListGroup` with the Review row (GAM-015)
 * and the "Life in Germany" row (GAM-016, only with topics), then one `ListGroup` per unit.
 * A new learner gets an `EmptyState` with "Go to Learn" first (no Review row).
 * Self-contained: reads the active course, its manifest, results and hearts through the
 * feature hooks; `/practice` (PLT-026) renders it with no props.
 */
export function PracticeScreen(options: PracticeScreenProps) {
  const { courseId, pending } = useActiveCourseId();
  const { getCourse } = useContentRepository();
  const course = useQuery({ ...courseQuery(courseId, getCourse), enabled: !pending });
  const { status, progress } = useUserProgress(courseId, options);
  const results = useQuery({ ...progressQuery(courseId), enabled: !pending });
  const hearts = useHearts();
  const queue = useReviewQueue({
    ...(pending ? {} : { courseId }),
    ...(options.timeZone ? { timeZone: options.timeZone } : {}),
  });
  const topics = useCourseTopics(courseId, !pending);
  const topicCount = topics.data?.length ?? 0;

  const completed = status === "success" && progress ? progress.completedLessonIds : NO_COMPLETED;
  const groups = useMemo(
    () => (course.data ? buildPracticeList(course.data, completed, results.data ?? []) : []),
    [course.data, completed, results.data],
  );

  // PD-065: practice is free only while practice costs no hearts.
  const free = !GAME_CONFIG.practiceCostsHearts;
  const view = hearts.view;
  const error = course.isError || status === "error";
  const loading = !error && (pending || !course.data || status === "loading");
  const empty = !error && !loading && groups.length === 0;
  // DES-005 5.03: a new learner sees no Review row (nothing to review yet).
  const showReview = !pending && !empty && hasReviewRow(queue);
  const showTopics = !pending && topicCount > 0;

  const shortcuts =
    showReview || showTopics ? (
      <ListGroup>
        {showReview && <ReviewRow queue={queue} />}
        {showTopics && <TopicsRow count={topicCount} />}
      </ListGroup>
    ) : null;

  let body;
  if (error) {
    body = (
      <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
        <Lumi pose="ember" size="sm" />
        <p role="alert" className="text-heading text-fg">
          {PRACTICE_ERROR_TEXT}
        </p>
        <Button
          variant="primary"
          size="lg"
          onClick={() => {
            void course.refetch();
            void results.refetch();
          }}
        >
          {PRACTICE_RETRY_TEXT}
        </Button>
      </Card>
    );
  } else if (loading) {
    body = <PracticeSkeleton />;
  } else if (!empty) {
    body = groups.map((group) => <UnitGroup key={group.unit.id} group={group} />);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-6" data-testid="practice">
      <PageHeader
        title={PRACTICE_TITLE}
        description={PRACTICE_INTRO_TEXT}
        trailing={free && view ? <HeartsStat current={view.current} max={view.max} /> : undefined}
      />
      {empty && (
        // DES-005 5.03/5.04: first, so "Go to Learn" stays above the fold at 375 × 667.
        <EmptyState
          placement="inline"
          pose="happy"
          title={PRACTICE_EMPTY_TITLE}
          body={PRACTICE_EMPTY_TEXT}
          action={{ label: GO_TO_LEARN_TEXT, href: "/" }}
          className="py-2"
        />
      )}
      {/* GAM-015 AC9 / GAM-016 AC1: Review and Topics between the intro and the lessons. */}
      {shortcuts}
      {body}
    </div>
  );
}
