"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Slug } from "@/contracts";
import {
  settingsQuery,
  useActiveCourseId,
  useUserProgress,
  type UseProgressOptions,
} from "@/features/gamification";
import { topicsQueryOptions, useContentRepository } from "@/lib/content";
import { courseQuery } from "../data/course-query";
import { buildTopicViews, computePathNodes, type TopicView } from "../rules";

const NO_COMPLETED: readonly Slug[] = [];

/**
 * The topics of a course (`["topics", courseId]`, ADR-021). `enabled: false` while the
 * course id is still being read. Bundled data: works offline (the app's query defaults use
 * `networkMode: "always"`).
 */
export function useCourseTopics(courseId: Slug, enabled = true) {
  const repository = useContentRepository();
  return useQuery({ ...topicsQueryOptions(repository, courseId), enabled });
}

export type TopicsScreenData =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "empty" }
  | { status: "success"; topics: TopicView[] };

/**
 * Everything the Topics screen shows (GAM-016 AC3–AC15). The lesson states come from
 * `computePathNodes` with the same inputs Learn's `SkillPath` uses: the active course's
 * manifest (`["content", courseId]`), the completed lesson ids of `useUserProgress`
 * (`[]` if the results can't be read, as on the path), no active lesson, and
 * `Settings.startLevel` (`null` on a settings error). Finishing a lesson invalidates
 * `["progress", courseId]` and a start-level change writes `["settings"]`, so states and
 * counts update without a reload (AC11).
 */
export function useTopicsScreen(options: UseProgressOptions = {}): TopicsScreenData {
  const { courseId, pending } = useActiveCourseId();
  const { getCourse } = useContentRepository();
  const course = useQuery({ ...courseQuery(courseId, getCourse), enabled: !pending });
  const topics = useCourseTopics(courseId, !pending);
  const settings = useQuery(settingsQuery());
  const { status, progress } = useUserProgress(courseId, options);

  const startLevel = settings.data?.startLevel ?? null;
  const completed = status === "success" && progress ? progress.completedLessonIds : NO_COMPLETED;
  const views = useMemo(() => {
    if (!course.data || !topics.data) return null;
    const nodes = computePathNodes(course.data, completed, null, startLevel ?? undefined);
    return buildTopicViews(course.data, topics.data, nodes, startLevel);
  }, [course.data, topics.data, completed, startLevel]);

  if (course.isError || topics.isError) {
    return {
      status: "error",
      retry: () => {
        if (course.isError) void course.refetch();
        if (topics.isError) void topics.refetch();
      },
    };
  }
  if (pending || !views || status === "loading" || settings.isPending) return { status: "loading" };
  if (views.length === 0) return { status: "empty" };
  return { status: "success", topics: views };
}
