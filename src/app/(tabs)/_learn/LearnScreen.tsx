"use client";

import { useQuery } from "@tanstack/react-query";
import { VisuallyHidden } from "@/components/ui";
import {
  GamificationTopBar,
  GoalPlanCard,
  settingsQuery,
  useGoalPlan,
} from "@/features/gamification";
import { SkillPath } from "@/features/path";
import { startLevelOptions } from "@/features/profile";
import { useContentRepository, useCourse } from "@/lib/content";
import { useFlashToast } from "../../_shell/flash-toast";
import { InstallCard } from "../../_shell/InstallCard";
import { FirstPullStatus } from "./FirstPullStatus";
import { learnCourseId } from "./course-caption";
import { useGoalPlanActions } from "./use-goal-plan-actions";
import { usePreloadCourseLessons } from "./use-preload-course-lessons";

/**
 * Learn (PLT-009; layout DES-004-FU FU-1, PD-098), top to bottom: the sticky, full-bleed
 * `GamificationTopBar` (GAM-007; course chip, stats, level chip and the Today button),
 * `FirstPullStatus`, PLT-005's install card (only when installable), then the `SkillPath`
 * (GAM-008). Streak message, daily goal ring and goal plan live in the bar's Today popover;
 * the course and level are the bar's chips (PLT-024 AC 9 as amended by PD-098). The page
 * adds no spinner or error of its own: each block shows its own skeleton and error state
 * (AC 11).
 *
 * The course is `Settings.courseId` from `["settings"]` (ADR-005), falling back to
 * `DEFAULT_COURSE_ID` (`en-de`) before settings are read or when the course isn't
 * registered any more (PLT-024 AC 7). Guests already on `en-es` keep Spanish (AC 8).
 * Everything reads Dexie and the bundled content, so Learn renders progress offline
 * (AC 7); the course's lessons are preloaded so they open offline too (PLT-007
 * criterion 7). GAM-013's `GoalPlanCard` goes into the Today popover through the bar's
 * `today` slot; "Use <n> XP a day" saves the daily goal through the same settings update
 * as Profile (PLT-027 AC 10–12). On a course without a level with lessons
 * (Einbürgerungstest, en-es) there is no goal-date UI at all (FIX-014); the saved plan is
 * left untouched.
 */
export function LearnScreen() {
  const settings = useQuery(settingsQuery());
  const courseId = learnCourseId(settings.data?.courseId);
  const { getCourse } = useContentRepository();
  usePreloadCourseLessons(courseId);
  // E.g. "Finish the earlier lessons first." after a locked lesson's URL (AC 4).
  useFlashToast();
  // PLT-027: the goal-date card (GAM-013); "Use <n> XP a day" saves the daily goal.
  const goalPlan = useGoalPlan({ courseId });
  // FIX-014: nothing until the course is known (no link flashing in and out), then the
  // card only on a course with at least one level with lessons.
  const course = useCourse(courseId);
  const courseHasLevels = course.data ? startLevelOptions(course.data).length > 0 : false;
  const { onUseSuggestedGoal } = useGoalPlanActions();

  return (
    <div className="flex flex-col gap-2" data-testid="learn">
      <VisuallyHidden as="h1">Learn</VisuallyHidden>
      {/* FU-1: full-bleed (cancels main's px-4 for the bar); flush with the top. */}
      <GamificationTopBar
        courseId={courseId}
        // Full-bleed; `main` has no top padding on the tabs (DES-007 (a)), so it sits at y = 0.
        // DES-009: at 200 % zoom (under 240 px) the bar scrolls away with the page instead of
        // covering a third of the 406 px viewport.
        className="sticky top-0 z-10 -mx-4 max-[239px]:static"
        today={
          <GoalPlanCard
            status={courseHasLevels ? goalPlan : undefined}
            onUseSuggestedGoal={onUseSuggestedGoal}
          />
        }
      />
      <FirstPullStatus />
      <InstallCard />
      <SkillPath courseId={courseId} loadCourse={getCourse} className="px-0 pt-0" />
    </div>
  );
}
