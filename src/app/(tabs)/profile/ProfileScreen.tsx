"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ListGroup, PageHeader } from "@/components/ui";
import { settingsQuery, useProgressInputs, useUserProgress } from "@/features/gamification";
import {
  effectiveStartLevel,
  joinedLabel,
  ProfileHeader,
  profileDisplayName,
  profileInitials,
  ProfileStats,
  profileSubtitle,
  useGuestProfile,
  WeeklyXpChart,
  weeklyXpByDay,
} from "@/features/profile";
import { useCourse } from "@/lib/content";
import { languageName } from "../../onboarding/course-labels";
import { learnCourseId } from "../_learn/course-caption";
import { AccountCard } from "./AccountCard";
import { AccountRows } from "./AccountRows";
import { CourseRow } from "./CourseRow";
import { DailyGoalRow } from "./DailyGoalRow";
import { GoalDateRow } from "./GoalDateRow";
import { SoundEffectsRow } from "./SoundEffectsRow";
import { StartLevelRow } from "./StartLevelRow";

export const SETTINGS_ID = "settings";

/**
 * Profile (design v2 screen 8, PLT-026; v3 DES-007), real data only (PD-066 §7): the
 * "Profile" `PageHeader`; the identity row with avatar, name, course and join date; 2 × 2
 * stat tiles; "XP this week" from the saved lesson results with the daily-goal line; the
 * Settings `ListGroup`; then the account card ("Save your progress" for a guest) and the
 * Account rows. Everything reads Dexie through
 * the shared query keys, so values update after a lesson without a reload. No league,
 * words learned or achievements.
 */
export function ProfileScreen() {
  const profile = useGuestProfile((s) => s.profile);
  const settings = useQuery(settingsQuery());
  const courseId = learnCourseId(settings.data?.courseId);
  const course = useCourse(courseId);
  const inputs = useProgressInputs(courseId);
  const { status, progress } = useUserProgress(courseId);

  const days = useMemo(
    () => (inputs.results ? weeklyXpByDay(inputs.results, inputs.today) : null),
    [inputs.results, inputs.today],
  );

  const language = course.data ? languageName(course.data.learningLanguage) : null;
  const subtitle = profileSubtitle(language, joinedLabel(profile));
  const startLevel = course.data
    ? effectiveStartLevel(course.data, settings.data?.startLevel)
    : null;

  return (
    <div className="flex flex-col gap-4.5" data-testid="profile">
      <div>
        <PageHeader title="Profile" />
        <ProfileHeader
          name={profileDisplayName(profile)}
          initials={profileInitials(profile)}
          subtitle={subtitle}
        />
      </div>
      <ProfileStats
        status={status === "success" && course.isPending ? "loading" : status}
        values={
          progress
            ? {
                streakDays: progress.streak.current,
                totalXp: progress.totalXp,
                lessonsDone: progress.lessonsCompletedCount,
                startLevel,
              }
            : null
        }
      />
      {inputs.status === "success" && days ? (
        <WeeklyXpChart status="success" days={days} goalXp={inputs.goalXp} />
      ) : (
        <WeeklyXpChart
          status={inputs.status === "error" ? "error" : "loading"}
          goalXp={inputs.goalXp}
        />
      )}
      <div id={SETTINGS_ID} className="scroll-mt-4">
        <ListGroup label="Settings">
          <CourseRow />
          <DailyGoalRow />
          <GoalDateRow />
          <StartLevelRow />
          <SoundEffectsRow />
        </ListGroup>
      </div>
      <AccountCard />
      <AccountRows />
    </div>
  );
}
