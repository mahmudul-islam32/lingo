"use client";

import Link from "next/link";
import { useCallback, useId, useState } from "react";
import type { Slug } from "@/contracts";
import {
  Button,
  Card,
  Lumi,
  PageHeader,
  Skeleton,
  VisuallyHidden,
  cn,
  linkButtonClassName,
} from "@/components/ui";
import type { UseProgressOptions } from "@/features/gamification";
import { ChevronIcon } from "../components/ChevronIcon";
import { isTopicLessonPlayable, lessonHref, type TopicLessonView, type TopicView } from "../rules";
import {
  PRACTICE_HREF,
  TOPICS_BACK_TEXT,
  TOPICS_EMPTY_BACK_TEXT,
  TOPICS_EMPTY_TEXT,
  TOPICS_ERROR_TEXT,
  TOPICS_INTRO_TEXT,
  TOPICS_LOADING_TEXT,
  TOPICS_RETRY_TEXT,
  TOPICS_TITLE,
  TOPIC_STATE_TEXT,
  topicLessonMeta,
  topicProgressText,
} from "./copy";
import { TopicStateIcon } from "./TopicStateIcon";
import { useTopicsScreen, type TopicsScreenData } from "./use-topics";

/** Skeleton rows while loading (AC12): same height as a collapsed topic row. */
export const TOPICS_SKELETON_ROWS = 7;

const ROW_FOCUS = "focus-visible:focus-ring";

/** DES-005 5.07: the shared PageHeader with its 44 px back link (replaces the soft pill). */
function Header() {
  return (
    <PageHeader
      title={TOPICS_TITLE}
      backHref={PRACTICE_HREF}
      backLabel={TOPICS_BACK_TEXT}
      description={TOPICS_INTRO_TEXT}
    />
  );
}

function TopicsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-3" data-testid="topics-skeleton">
      <VisuallyHidden>{TOPICS_LOADING_TEXT}</VisuallyHidden>
      {Array.from({ length: TOPICS_SKELETON_ROWS }, (_, i) => (
        <Skeleton key={i} shape="rect" className="h-28 rounded-card" />
      ))}
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
      <Lumi pose="ember" size="sm" />
      <p role="alert" className="text-heading text-fg">
        {TOPICS_ERROR_TEXT}
      </p>
      <Button variant="primary" size="lg" className="w-full" onClick={onRetry}>
        {TOPICS_RETRY_TEXT}
      </Button>
      <Link href={PRACTICE_HREF} className={cn(linkButtonClassName("soft", "md"), "w-full")}>
        {TOPICS_BACK_TEXT}
      </Link>
    </Card>
  );
}

function EmptyState() {
  return (
    <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
      <Lumi pose="idle" size="sm" />
      <p className="text-heading text-fg">{TOPICS_EMPTY_TEXT}</p>
      <Link href={PRACTICE_HREF} className={cn(linkButtonClassName("primary", "lg"), "w-full")}>
        {TOPICS_EMPTY_BACK_TEXT}
      </Link>
    </Card>
  );
}

/** Screen-reader pause after a visible part, inside its span (no extra space before it). */
const COMMA = <VisuallyHidden>,</VisuallyHidden>;

/**
 * The visible text of a row is its accessible name (WCAG 2.5.3, axe
 * `label-content-name-mismatch`): "<title>, A1 · Unit 11, Up next", the commas sr-only.
 */
function LessonRowContent({ entry }: { entry: TopicLessonView }) {
  const { state } = entry;
  return (
    <>
      <TopicStateIcon state={state} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="line-clamp-2 font-bold wrap-break-word hyphens-auto">
          {entry.lesson.title}
          {COMMA}
        </span>
        <span className="text-body text-fg-muted">
          {topicLessonMeta(entry.level, entry.unitNumber)}
          {COMMA}
        </span>
      </span>
      <span
        className={cn(
          "shrink-0 text-body font-bold",
          state === "up_next" ? "text-primary-fg" : "text-fg-muted",
        )}
      >
        {TOPIC_STATE_TEXT[state]}
      </span>
    </>
  );
}

const LESSON_ROW = "flex min-h-12 w-full items-center gap-3 rounded-control px-2 py-2";

function LessonRow({ entry }: { entry: TopicLessonView }) {
  return (
    <li data-lesson={entry.lesson.id} data-state={entry.state}>
      {isTopicLessonPlayable(entry.state) ? (
        // AC7: the same URL as the path; the lesson route decides lesson or practice.
        <Link
          href={lessonHref(entry.lesson.id)}
          className={cn(LESSON_ROW, "text-fg hover:bg-primary-tint", ROW_FOCUS)}
        >
          <LessonRowContent entry={entry} />
        </Link>
      ) : (
        // AC8 (PD-064): no link, not focusable, no tap action; reads
        // "<title>, A2 · Unit 12, Locked" from its visible text.
        <div className={cn(LESSON_ROW, "text-fg-muted")}>
          <LessonRowContent entry={entry} />
        </div>
      )}
    </li>
  );
}

interface TopicRowProps {
  view: TopicView;
  expanded: boolean;
  onToggle: (id: Slug) => void;
}

function TopicRow({ view, expanded, onToggle }: TopicRowProps) {
  const panelId = useId();
  const { topic } = view;
  return (
    <Card as="li" padding="none" data-topic={topic.id} className="flex flex-col">
      <h2>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => onToggle(topic.id)}
          className={cn(
            "flex min-h-12 w-full items-start gap-3 rounded-card px-4 py-3.5 text-left",
            ROW_FOCUS,
          )}
        >
          {/* DES-005 5.07: title, two-line description, then a 4 px bar + "1 of 3 done". */}
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="line-clamp-2 text-body-lg font-bold wrap-break-word hyphens-auto text-fg max-[239px]:line-clamp-none">
              {topic.title}
            </span>
            {/* Expanded: the whole description shows (DES-009 9.19, long ones at 375 px). */}
            <span
              data-testid="topic-description"
              className={cn(
                "line-clamp-2 text-body wrap-break-word text-fg-muted max-[239px]:line-clamp-none",
                expanded && "line-clamp-none",
              )}
            >
              {topic.description}
            </span>
            <span className="mt-1 flex items-center gap-3">
              {/* Decorative: the caption next to it says the same (no second progressbar
                  inside the disclosure button). */}
              <span
                aria-hidden="true"
                data-testid="topic-progress"
                className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-track"
              >
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{
                    width: `${view.total ? Math.round((view.done / view.total) * 100) : 0}%`,
                  }}
                />
              </span>
              <span className="shrink-0 text-caption text-fg-muted tabular-nums">
                {topicProgressText(view.done, view.total)}
              </span>
            </span>
          </span>
          <ChevronIcon
            size={20}
            className={cn(
              "mt-0.5 shrink-0 text-primary motion-safe:transition-transform motion-safe:duration-(--duration-fast)",
              expanded && "rotate-180",
            )}
          />
        </button>
      </h2>
      <ul id={panelId} hidden={!expanded} className="flex flex-col gap-1 px-2 pb-3">
        {view.lessons.map((entry) => (
          <LessonRow key={entry.lesson.id} entry={entry} />
        ))}
      </ul>
    </Card>
  );
}

export interface TopicsScreenViewProps {
  data: TopicsScreenData;
}

/** Presentational Topics screen: header plus the loading, error, empty or list state. */
export function TopicsScreenView({ data }: TopicsScreenViewProps) {
  // AC4: all collapsed at first; several may be open at once.
  const [open, setOpen] = useState<ReadonlySet<Slug>>(() => new Set());
  const onToggle = useCallback((id: Slug) => {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  let body;
  switch (data.status) {
    case "loading":
      body = <TopicsSkeleton />;
      break;
    case "error":
      body = <ErrorState onRetry={data.retry} />;
      break;
    case "empty":
      body = <EmptyState />;
      break;
    case "success":
      body = (
        <ul className="flex flex-col gap-3" aria-label={TOPICS_TITLE}>
          {data.topics.map((view) => (
            <TopicRow
              key={view.topic.id}
              view={view}
              expanded={open.has(view.topic.id)}
              onToggle={onToggle}
            />
          ))}
        </ul>
      );
      break;
  }

  return (
    <div
      className="mx-auto flex w-full max-w-md flex-col gap-4 pb-6"
      data-testid="topics"
      data-state={data.status}
    >
      <Header />
      {body}
    </div>
  );
}

export type TopicsScreenProps = UseProgressOptions;

/**
 * `/topics` (GAM-016, PD-086): "Life in Germany" topics of the active course, each a
 * disclosure listing its lessons with the same Done / Up next / Open / Locked state as the
 * path. Self-contained: the route renders it with no props.
 */
export function TopicsScreen(options: TopicsScreenProps) {
  return <TopicsScreenView data={useTopicsScreen(options)} />;
}
