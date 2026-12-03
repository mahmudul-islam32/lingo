import { describe, expect, it } from "vitest";
import { LessonResultSchema, SettingsSchema, type ExerciseOutcome } from "@/contracts";
import {
  fromLessonResultRow,
  fromSettingsRow,
  serverInstant,
  toLessonResultRow,
  toProfileRow,
  toSettingsRow,
} from "../mapping";
import { result, USER } from "./fakes";

const outcomes: ExerciseOutcome[] = [
  {
    lessonId: "greetings-1",
    exerciseId: "e1",
    exerciseType: "multiple_choice",
    outcome: "correct",
  },
  {
    lessonId: "greetings-1",
    exerciseId: "e2",
    exerciseType: "word_bank_translate",
    outcome: "correct",
  },
  { lessonId: "greetings-1", exerciseId: "e3", exerciseType: "match_pairs", outcome: "correct" },
  { lessonId: "greetings-1", exerciseId: "e4", exerciseType: "cloze", outcome: "incorrect" },
  { lessonId: "greetings-1", exerciseId: "e5", exerciseType: "listen", outcome: "skipped" },
];

describe("column mapping (ADR-020 §5, §6)", () => {
  it("lesson results: xp split, kind default, outcomes, no user_id; and back", () => {
    const plain = result(1);
    const row = toLessonResultRow(plain);
    expect(row).toMatchObject({
      xp_base: 10,
      xp_perfect_bonus: 0,
      kind: "lesson",
      exercise_outcomes: null,
    });
    expect("user_id" in row).toBe(false);
    const back = LessonResultSchema.parse(
      fromLessonResultRow({
        ...row,
        started_at: "2026-11-07T10:00:00+00:00",
        duration_ms: "270000",
      }),
    );
    expect(back).toEqual({ ...plain, kind: "lesson" });

    const rich = result(2, { kind: "lesson", exerciseOutcomes: outcomes });
    expect(LessonResultSchema.parse(fromLessonResultRow(toLessonResultRow(rich)))).toEqual(rich);
  });

  it("settings: startLevel, normalized goalPlans, never the legacy goalPlan", () => {
    const row = toSettingsRow(
      {
        courseId: "en-de",
        dailyGoalXp: 20,
        soundEffectsEnabled: true,
        speakingExercisesEnabled: true,
        goalPlan: { targetLevel: "A2", targetDate: "2027-01-01" },
        updatedAt: "2026-11-28T10:00:00.000Z",
      },
      USER,
    );
    expect(row).toEqual({
      user_id: USER,
      course_id: "en-de",
      daily_goal_xp: 20,
      sound_effects_enabled: true,
      speaking_exercises_enabled: true,
      start_level: null,
      goal_plans: { "en-de": { targetLevel: "A2", targetDate: "2027-01-01" } },
      updated_at: "2026-11-28T10:00:00.000Z",
    });
    expect(
      toSettingsRow({ ...SettingsSchema.parse(fromSettingsRow(row)), goalPlans: {} }, USER)
        .goal_plans,
    ).toBeNull();
  });

  it("profile: the avatar is split and joined_at is sent", () => {
    expect(
      toProfileRow(
        {
          displayName: "Mia",
          avatar: { kind: "preset", presetId: "lantern-1" },
          onboardedAt: null,
          updatedAt: "2026-11-28T10:00:00.000Z",
        },
        USER,
        "2026-11-01T00:00:00.000Z",
      ),
    ).toEqual({
      user_id: USER,
      display_name: "Mia",
      avatar_kind: "preset",
      avatar_preset_id: "lantern-1",
      joined_at: "2026-11-01T00:00:00.000Z",
      onboarded_at: null,
      updated_at: "2026-11-28T10:00:00.000Z",
    });
  });

  it.each([
    ["2026-11-28T10:00:00.123456+00:00", "2026-11-28T10:00:00.123456Z"],
    ["2026-11-28 10:00:00.1+00", "2026-11-28T10:00:00.1Z"],
    ["2026-11-28T10:00:00Z", "2026-11-28T10:00:00Z"],
    ["2026-11-28T12:00:00+02:00", "2026-11-28T10:00:00.000Z"],
    ["", null],
    [null, null],
  ])("serverInstant(%j) = %j", (input, out) => {
    expect(serverInstant(input)).toBe(out);
  });
});
