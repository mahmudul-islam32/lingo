/**
 * PLT-030: the course registry as this build shows it. `COURSE_REGISTRY` stays the full
 * list (every course still loads by id and keeps its lesson routes); this is the same list
 * with the courses from `NEXT_PUBLIC_HIDDEN_COURSES` marked `hidden`.
 */
import { COURSE_REGISTRY, type CourseRegistryEntry } from "./bundled-content";
import { DEFAULT_COURSE_ID } from "./constants";
import {
  describeIgnoredHiddenCourses,
  parseHiddenCourses,
  withHiddenCourses,
  type HiddenCoursesConfig,
} from "./hidden-courses";

// Next.js inlines `NEXT_PUBLIC_*` at build time only when the variable is named literally.
export const HIDDEN_COURSES: HiddenCoursesConfig = parseHiddenCourses(
  process.env.NEXT_PUBLIC_HIDDEN_COURSES,
  COURSE_REGISTRY,
  DEFAULT_COURSE_ID,
);

/** The registry with this build's hidden courses applied (display order unchanged). */
export const VISIBLE_COURSE_REGISTRY: readonly CourseRegistryEntry[] = withHiddenCourses(
  COURSE_REGISTRY,
  HIDDEN_COURSES.hidden,
);

// Ignored ids are reported in the build (server) log, once per process, never to learners.
const LOGGED = Symbol.for("polyglow.hidden-courses.logged");
const flags = globalThis as typeof globalThis & { [LOGGED]?: boolean };
if (typeof window === "undefined" && !flags[LOGGED]) {
  flags[LOGGED] = true;
  for (const line of describeIgnoredHiddenCourses(HIDDEN_COURSES)) console.warn(line);
}
