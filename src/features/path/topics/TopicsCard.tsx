"use client";

import Link from "next/link";
import type { Slug } from "@/contracts";
import { VisuallyHidden, cn } from "@/components/ui";
import { ChevronIcon } from "../components/ChevronIcon";
import { TOPICS_CARD_LINE, TOPICS_HREF, TOPICS_TITLE, topicCountText } from "./copy";
import { useCourseTopics } from "./use-topics";

export interface TopicsCardViewProps {
  /** Number of topics of the active course. */
  count: number;
  className?: string;
}

/**
 * Practice "Life in Germany" card (GAM-016 AC1, PD-086): Review-card style, one link to
 * `/topics`, named by its visible text: "Life in Germany, Lessons for everyday situations,
 * 7 topics" (`topicsCardName`). Renders nothing for `count` 0 (AC2).
 */
export function TopicsCardView({ count, className }: TopicsCardViewProps) {
  if (count <= 0) return null;
  return (
    <Link
      href={TOPICS_HREF}
      data-testid="topics-card"
      className={cn(
        "flex min-h-12 items-center gap-3 rounded-card border-2 border-border bg-surface p-4 text-fg shadow-3d-card",
        "hover:border-primary-ring focus-visible:focus-ring",
        className,
      )}
    >
      {/* The sr-only commas sit inside the text spans, so browsers don't add a space
          before them: "Life in Germany, Lessons for everyday situations, 7 topics". */}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-display text-xl leading-tight font-bold break-words text-fg">
          {TOPICS_TITLE}
          <VisuallyHidden>,</VisuallyHidden>
        </span>
        <span className="break-words text-fg-muted">
          {TOPICS_CARD_LINE}
          <VisuallyHidden>,</VisuallyHidden>
        </span>
        <span className="text-sm font-bold text-primary-fg">{topicCountText(count)}</span>
      </span>
      <ChevronIcon className="shrink-0 -rotate-90 text-primary" />
    </Link>
  );
}

export interface TopicsCardProps {
  courseId: Slug;
  className?: string;
}

/**
 * Reads the course's topics and renders `TopicsCardView`. Nothing while loading, on a
 * read error or without topics, so Practice is otherwise unchanged (AC2).
 */
export function TopicsCard({ courseId, className }: TopicsCardProps) {
  const topics = useCourseTopics(courseId);
  return <TopicsCardView count={topics.data?.length ?? 0} className={className} />;
}
