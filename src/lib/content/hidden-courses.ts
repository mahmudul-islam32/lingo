/**
 * PLT-030 (PD-105, PD-084): hide courses with a build-time setting. A deployment sets
 * `NEXT_PUBLIC_HIDDEN_COURSES` to a comma-separated list of course ids, e.g. the public
 * launch's `telc-b1-en-de,einbuergerung-en-de`. Listed courses are treated as `hidden` on top
 * of the registry's own (`en-es`): not offered in onboarding or for a new choice in Profile,
 * but they still load by id, so learners already on them keep playing (PD-030 #3).
 *
 * Unset or empty changes nothing. Unknown ids and the default course are ignored (the
 * default can't be hidden, so at least one course is always available) and logged once.
 */
import type { CourseRegistryEntry } from "./bundled-content";

export type IgnoredHiddenCourseReason = "unknown" | "default";

export interface HiddenCoursesConfig {
  /** Registry ids to hide, in registry order, without duplicates. */
  hidden: readonly string[];
  /** Listed ids that were ignored, and why. */
  ignored: readonly { id: string; reason: IgnoredHiddenCourseReason }[];
}

/**
 * Parses the comma-separated list: whitespace is ignored, empty items and duplicates are
 * dropped, ids not in the registry and `defaultCourseId` are ignored with a reason.
 */
export function parseHiddenCourses(
  raw: string | undefined,
  registry: readonly CourseRegistryEntry[],
  defaultCourseId: string,
): HiddenCoursesConfig {
  const listed = [
    ...new Set(
      (raw ?? "")
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    ),
  ];
  const known = new Set(registry.map((course) => course.id));
  const ignored: { id: string; reason: IgnoredHiddenCourseReason }[] = [];
  const hide = new Set<string>();
  for (const id of listed) {
    if (!known.has(id)) ignored.push({ id, reason: "unknown" });
    else if (id === defaultCourseId) ignored.push({ id, reason: "default" });
    else hide.add(id);
  }
  return {
    hidden: registry.filter((course) => hide.has(course.id)).map((course) => course.id),
    ignored,
  };
}

/** The registry with every id in `hidden` set to `hidden` (others unchanged, same order). */
export function withHiddenCourses(
  registry: readonly CourseRegistryEntry[],
  hidden: readonly string[],
): CourseRegistryEntry[] {
  const hide = new Set(hidden);
  return registry.map((course) =>
    hide.has(course.id) ? { ...course, visibility: "hidden" } : course,
  );
}

/** One line per ignored id, for the build log. */
export function describeIgnoredHiddenCourses(config: HiddenCoursesConfig): string[] {
  return config.ignored.map(({ id, reason }) =>
    reason === "default"
      ? `NEXT_PUBLIC_HIDDEN_COURSES: "${id}" is the default course and can't be hidden; ignored.`
      : `NEXT_PUBLIC_HIDDEN_COURSES: "${id}" is not a bundled course; ignored.`,
  );
}
