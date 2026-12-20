import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COURSE_REGISTRY,
  DEFAULT_COURSE_ID,
  VISIBLE_COURSE_REGISTRY,
  contentRepository,
  describeIgnoredHiddenCourses,
  listAvailableCourses,
  listCourseChoices,
  parseHiddenCourses,
  withHiddenCourses,
} from "@/lib/content";

const LAUNCH = "telc-b1-en-de,einbuergerung-en-de";
const parse = (raw: string | undefined) =>
  parseHiddenCourses(raw, COURSE_REGISTRY, DEFAULT_COURSE_ID);
const ids = (courses: { id: string }[]) => courses.map((c) => c.id);

describe("NEXT_PUBLIC_HIDDEN_COURSES parsing (PLT-030 AC 1-3)", () => {
  it("unset or empty hides nothing extra", () => {
    for (const raw of [undefined, "", "  ", " , ,"]) {
      expect(parse(raw)).toEqual({ hidden: [], ignored: [] });
    }
  });

  it("ignores whitespace and duplicates; keeps registry order", () => {
    expect(parse(" einbuergerung-en-de ,telc-b1-en-de,  telc-b1-en-de ").hidden).toEqual([
      "telc-b1-en-de",
      "einbuergerung-en-de",
    ]);
  });

  it("ignores unknown ids and the default course, with a reason for the build log", () => {
    const config = parse(`en-fr, ${DEFAULT_COURSE_ID}, telc-b1-en-de, en-fr`);
    expect(config.hidden).toEqual(["telc-b1-en-de"]);
    expect(config.ignored).toEqual([
      { id: "en-fr", reason: "unknown" },
      { id: DEFAULT_COURSE_ID, reason: "default" },
    ]);
    expect(describeIgnoredHiddenCourses(config)).toEqual([
      'NEXT_PUBLIC_HIDDEN_COURSES: "en-fr" is not a bundled course; ignored.',
      `NEXT_PUBLIC_HIDDEN_COURSES: "${DEFAULT_COURSE_ID}" is the default course and can't be hidden; ignored.`,
    ]);
  });

  it("an already hidden course (en-es) may be listed; it simply stays hidden", () => {
    expect(parse("en-es").hidden).toEqual(["en-es"]);
  });
});

describe("merged visibility (PLT-030 AC 1, 2)", () => {
  it("with the launch list: German available, the exam courses and Spanish hidden", () => {
    const registry = withHiddenCourses(COURSE_REGISTRY, parse(LAUNCH).hidden);
    expect(Object.fromEntries(registry.map((c) => [c.id, c.visibility]))).toEqual({
      "en-de": "available",
      "telc-b1-en-de": "hidden",
      "einbuergerung-en-de": "hidden",
      "en-es": "hidden",
    });
    // Same order, and the source registry is not mutated.
    expect(ids(registry)).toEqual(ids([...COURSE_REGISTRY]));
    expect(COURSE_REGISTRY.find((c) => c.id === "telc-b1-en-de")?.visibility).toBe("available");
  });

  it("unset in this test build: the visible registry equals the registry (only en-es hidden)", () => {
    expect(VISIBLE_COURSE_REGISTRY).toEqual(COURSE_REGISTRY);
  });

  it("the default course is always available, so at least one course is offered", () => {
    const everything = parse(COURSE_REGISTRY.map((c) => c.id).join(","));
    const registry = withHiddenCourses(COURSE_REGISTRY, everything.hidden);
    expect(registry.filter((c) => c.visibility === "available").map((c) => c.id)).toEqual([
      DEFAULT_COURSE_ID,
    ]);
  });
});

describe("course lists with an injected list (PLT-030 AC 4, 5, 8)", () => {
  const launch = withHiddenCourses(COURSE_REGISTRY, parse(LAUNCH).hidden);

  it("onboarding offers only German with the launch list", async () => {
    expect(ids(await listAvailableCourses(contentRepository, launch))).toEqual(["en-de"]);
  });

  it("unset: onboarding offers German and both exam courses, as on main", async () => {
    expect(ids(await listAvailableCourses())).toEqual([
      "en-de",
      "telc-b1-en-de",
      "einbuergerung-en-de",
    ]);
  });

  it("Profile choices: the available courses plus the current one when it is hidden", async () => {
    expect(ids(await listCourseChoices("telc-b1-en-de", contentRepository, launch))).toEqual([
      "en-de",
      "telc-b1-en-de",
    ]);
    expect(ids(await listCourseChoices("en-de", contentRepository, launch))).toEqual(["en-de"]);
    // A Spanish guest (hidden in the registry) sees Spanish as the current course too.
    expect(ids(await listCourseChoices("en-es"))).toEqual([
      "en-de",
      "telc-b1-en-de",
      "einbuergerung-en-de",
      "en-es",
    ]);
  });

  it("an existing device: a hidden current course still loads with its lessons", async () => {
    const telc = await contentRepository.getCourse("telc-b1-en-de");
    expect(telc.id).toBe("telc-b1-en-de");
    const firstLesson = telc.units[0]!.lessons[0]!;
    expect((await contentRepository.getLesson(telc.id, firstLesson.id)).id).toBe(firstLesson.id);
  });
});

describe("the build setting (PLT-030 AC 1, 3)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it("is read from NEXT_PUBLIC_HIDDEN_COURSES and logs ignored ids once", async () => {
    vi.stubEnv("NEXT_PUBLIC_HIDDEN_COURSES", `${LAUNCH}, en-de, nope`);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // jsdom has a window; the log is for the build (server) only.
    const savedWindow = globalThis.window;
    vi.stubGlobal("window", undefined);
    delete (globalThis as Record<symbol, unknown>)[Symbol.for("polyglow.hidden-courses.logged")];
    vi.resetModules();
    const mod = await import("../course-visibility");
    vi.stubGlobal("window", savedWindow);
    expect(mod.HIDDEN_COURSES.hidden).toEqual(["telc-b1-en-de", "einbuergerung-en-de"]);
    expect(
      mod.VISIBLE_COURSE_REGISTRY.filter((c) => c.visibility === "available").map((c) => c.id),
    ).toEqual(["en-de"]);
    expect(warn).toHaveBeenCalledTimes(2);
    vi.resetModules();
    await import("../course-visibility");
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
