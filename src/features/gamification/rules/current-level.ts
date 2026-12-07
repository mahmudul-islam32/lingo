/**
 * The level shown on the Learn top bar's level chip (DES-004 4.03): "A1 · 0 / 60". Pure.
 *
 * Mirrors the skill path (GAM-010/011): the current level is the level of the up-next
 * lesson, the first not-completed lesson from the start level on (`computePathNodes`
 * frontier); with none left, the last level that has lessons. Counts are completed /
 * total lessons of that level.
 */
import type { CefrLevel, Course, Slug } from "@/contracts";

export interface CurrentLevelSummary {
  level: CefrLevel;
  completed: number;
  total: number;
}

/** Custom event the level chip sends; the skill path answers with its level picker. */
export const LEVEL_PICKER_EVENT = "polyglow:open-level-picker";

export interface LevelPickerEventDetail {
  courseId: Slug;
  /** The chip, for focus return when the picker closes. */
  trigger: HTMLElement | null;
}

export function currentLevelSummary(
  course: Pick<Course, "levels" | "units">,
  completedLessonIds: readonly Slug[],
  startLevel?: CefrLevel | null,
): CurrentLevelSummary | null {
  const levels = course.levels;
  if (!levels || levels.length === 0) return null;
  const completed = new Set(completedLessonIds);
  const withLessons = course.units.filter((unit) => unit.lessons.length > 0);
  if (withLessons.length === 0) return null;

  const startUnit = startLevel ? withLessons.findIndex((unit) => unit.level === startLevel) : 0;
  const from = startUnit === -1 ? 0 : startUnit;
  let level: CefrLevel | undefined;
  for (const unit of withLessons.slice(from)) {
    if (unit.lessons.some((lesson) => !completed.has(lesson.id))) {
      level = unit.level;
      break;
    }
  }
  level ??= withLessons.at(-1)?.level;
  if (!level) return null;

  let done = 0;
  let total = 0;
  for (const unit of withLessons) {
    if (unit.level !== level) continue;
    for (const lesson of unit.lessons) {
      total += 1;
      if (completed.has(lesson.id)) done += 1;
    }
  }
  return { level, completed: done, total };
}

/** Visible chip text, "A1 · 0 / 60". */
export function levelChipText({ level, completed, total }: CurrentLevelSummary): string {
  return `${level} · ${completed} / ${total}`;
}

/**
 * Accessible name, "Level A1 · 0 / 60 lessons. Change level": contains the visible text
 * (WCAG 2.5.3, axe `label-content-name-mismatch`).
 */
export function levelChipName(summary: CurrentLevelSummary): string {
  return `Level ${levelChipText(summary)} lessons. Change level`;
}
