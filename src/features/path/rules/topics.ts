/**
 * Topics screen view model (GAM-016, PD-086, ADR-021). Pure: it reads the state of each
 * topic lesson from the SAME `computePathNodes` result (and start level) as Learn, so a
 * lesson is never shown differently here and on the path (AC6, no second unlock rule).
 */
import type { CefrLevel, Course, LessonSummary, PathNode, Slug, Topic } from "@/contracts";
import { findFrontier, pathNodeDisplay } from "./activation";
import { startLessonIndex } from "./compute-path-nodes";
import { buildPathSections } from "./path-sections";

/**
 * - `done`: `completed` on the path.
 * - `up_next`: the frontier Learn marks as up next (`findFrontier` at the start level).
 * - `open`: any other playable lesson (a lesson of a level before the start level, PD-064).
 * - `locked`: `locked` on the path; never a link (PD-064).
 */
export type TopicLessonState = "done" | "up_next" | "open" | "locked";

export interface TopicLessonView {
  lesson: LessonSummary;
  /** The lesson's path node (same object as Learn's `computePathNodes` result). */
  node: PathNode;
  state: TopicLessonState;
  /** CEFR level of the lesson's unit, `null` for courses without levels. */
  level: CefrLevel | null;
  /** 1-based unit number within its level (or the course), as on the path. */
  unitNumber: number;
}

export interface TopicView {
  topic: Topic;
  /** The topic's lessons in the data's order; ids not in the course are left out (AC10). */
  lessons: TopicLessonView[];
  /** Completed lessons of the topic (AC9). */
  done: number;
  /** Lessons shown (after dropping unknown ids). */
  total: number;
}

/** True for states that open `/lesson/<id>` (AC7): everything but `locked`. */
export function isTopicLessonPlayable(state: TopicLessonState): boolean {
  return state !== "locked";
}

/**
 * One `TopicView` per topic, in the data's order. `nodes` must be the result of
 * `computePathNodes(course, completedLessonIds, activeLessonId, startLevel)` and
 * `startLevel` the one passed to it, exactly as Learn computes them.
 */
export function buildTopicViews(
  course: Course,
  topics: readonly Topic[],
  nodes: readonly PathNode[],
  startLevel?: CefrLevel | null,
): TopicView[] {
  const frontierId = findFrontier(nodes, startLessonIndex(course, startLevel))?.lessonId ?? null;
  const entries = new Map<Slug, Omit<TopicLessonView, "state">>();
  for (const section of buildPathSections(course, nodes, startLevel)) {
    for (const unit of section.units) {
      for (const entry of unit.lessons) {
        entries.set(entry.lesson.id, {
          lesson: entry.lesson,
          node: entry.node,
          level: section.level?.level ?? unit.unit.level ?? null,
          unitNumber: entry.unitNumber,
        });
      }
    }
  }

  return topics.map((topic) => {
    const lessons = topic.lessonIds.flatMap((id): TopicLessonView[] => {
      const entry = entries.get(id);
      if (!entry) return [];
      return [{ ...entry, state: topicLessonState(entry.node, frontierId) }];
    });
    return {
      topic,
      lessons,
      done: lessons.filter((lesson) => lesson.state === "done").length,
      total: lessons.length,
    };
  });
}

function topicLessonState(node: PathNode, frontierId: Slug | null): TopicLessonState {
  switch (pathNodeDisplay(node, frontierId)) {
    case "completed":
      return "done";
    case "locked":
      return "locked";
    case "open":
      return "open";
    default:
      // `available` / `in_progress` only for the frontier.
      return "up_next";
  }
}
