"use client";

import Link from "next/link";
import { useCallback, useId, useState } from "react";
import type { Slug } from "@/contracts";
import { Button, Card, Lumi, Skeleton, VisuallyHidden, cn } from "@/components/ui";
import type { UseProgressOptions } from "@/features/gamification";
import { ChevronIcon } from "../components/ChevronIcon";
import { PRIMARY_LINK, SOFT_LINK } from "../practice/link-styles";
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

function BackIcon() {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      aria-hidden="true"
    >
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

function Header() {
  return (
    <header className="flex flex-col gap-3">
      <Link href={PRACTICE_HREF} className={cn(SOFT_LINK, "gap-1 self-start pl-3")}>
        <BackIcon />
        {TOPICS_BACK_TEXT}
      </Link>
      <h1 className="font-display text-[1.75rem] leading-tight font-extrabold text-fg">
        {TOPICS_TITLE}
      </h1>
      <p className="text-fg-muted">{TOPICS_INTRO_TEXT}</p>
    </header>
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
      <p role="alert" className="font-display text-lg font-bold text-fg">
        {TOPICS_ERROR_TEXT}
      </p>
      <Button variant="primary" size="lg" className="w-full" onClick={onRetry}>
        {TOPICS_RETRY_TEXT}
      </Button>
      <Link href={PRACTICE_HREF} className={cn(SOFT_LINK, "w-full")}>
        {TOPICS_BACK_TEXT}
      </Link>
    </Card>
  );
}

function EmptyState() {
  return (
    <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
      <Lumi pose="idle" size="sm" />
      <p className="font-display text-lg font-bold text-fg">{TOPICS_EMPTY_TEXT}</p>
      <Link href={PRACTICE_HREF} className={cn(PRIMARY_LINK, "w-full")}>
        {TOPICS_EMPTY_BACK_TEXT}
      </Link>
    </Card>
  );
}

/** Screen-reader pause between the visible parts, so the name reads as one phrase. */
const SEPARATOR = (
  <>
    <VisuallyHidden>,</VisuallyHidden>{" "}
  </>
);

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
        <span className="line-clamp-2 font-bold break-words">{entry.lesson.title}</span>
        {SEPARATOR}
        <span className="text-sm text-fg-muted">
          {topicLessonMeta(entry.level, entry.unitNumber)}
        </span>
      </span>
      {SEPARATOR}
      <span
        className={cn(
          "shrink-0 text-sm font-bold",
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
            "flex min-h-12 w-full items-start gap-3 rounded-card p-4 text-left",
            ROW_FOCUS,
          )}
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:justify-between sm:gap-3">
            <span className="flex min-w-0 flex-col gap-1">
              <span className="line-clamp-2 font-display text-lg leading-tight font-bold break-words text-fg">
                {topic.title}
              </span>
              <span className="break-words text-fg-muted">{topic.description}</span>
            </span>
            <span className="shrink-0 text-sm font-bold text-primary-fg sm:text-right">
              {topicProgressText(view.done, view.total)}
            </span>
          </span>
          <ChevronIcon
            className={cn(
              "mt-0.5 shrink-0 text-primary motion-safe:transition-transform",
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
      className="mx-auto flex w-full max-w-md flex-col gap-6 pb-6"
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
