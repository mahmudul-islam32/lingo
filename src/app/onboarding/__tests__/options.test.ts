import { describe, expect, it } from "vitest";
import { CourseSchema, DAILY_GOAL_OPTIONS } from "@/contracts";
import { listBundledCourses as loadCourses } from "@/lib/content";
import { COURSE_LABELS, courseLabel, languageName, speakersCaption } from "../course-labels";
import { GOAL_OPTIONS } from "../goal-options";

describe("goal options", () => {
  it("follow the contract options, in order, each with a label and hint", () => {
    expect(GOAL_OPTIONS.map((o) => o.xp)).toEqual([...DAILY_GOAL_OPTIONS]);
    expect(GOAL_OPTIONS.map((o) => `${o.label}: ${o.hint}`)).toEqual([
      "Casual: About 1 lesson a day",
      "Regular: About 2 lessons a day",
      "Serious: About 3 lessons a day",
      "Intense: About 5 lessons a day",
    ]);
  });

  it("each has its CON-006 4.4 minutes caption (≤ 24 characters)", () => {
    expect(GOAL_OPTIONS.map((o) => o.minutes)).toEqual([
      "About 5 minutes a day",
      "About 10 minutes a day",
      "About 15 minutes a day",
      "About 25 minutes a day",
    ]);
    for (const o of GOAL_OPTIONS) expect(o.minutes.length).toBeLessThanOrEqual(24);
  });
});

describe("course labels (CON-006 §3, PD-101)", () => {
  it("badges, tones and purpose lines per course id", () => {
    expect(courseLabel({ id: "en-de", learningLanguage: "de" })).toEqual({
      badge: "DE",
      tone: "glow",
      purpose: "German for everyday life",
    });
    expect(courseLabel({ id: "telc-b1-en-de", learningLanguage: "de" })).toEqual({
      badge: "B1",
      tone: "indigo",
      purpose: "Build up to the B1 exam",
    });
    expect(courseLabel({ id: "einbuergerung-en-de", learningLanguage: "de" })).toEqual({
      badge: "LiD",
      tone: "pink",
      purpose: "All 310 official test questions",
    });
    expect(courseLabel({ id: "en-es", learningLanguage: "es" })).toEqual({
      badge: "ES",
      tone: "coral",
      purpose: "Spanish basics for beginners",
    });
    for (const label of Object.values(COURSE_LABELS)) {
      expect(label.badge.length).toBeLessThanOrEqual(3);
      expect(label.purpose!.length).toBeLessThanOrEqual(32);
    }
  });

  it("an unknown course gets its language code in indigo and no purpose line", () => {
    expect(courseLabel({ id: "en-fr", learningLanguage: "fr" })).toEqual({
      badge: "FR",
      tone: "indigo",
      purpose: null,
    });
  });

  it("the speakers caption names the known language once", () => {
    expect(speakersCaption("en")).toBe("For English speakers");
  });
});

describe("course loader", () => {
  it("loads the bundled courses, default en-de first, valid against CourseSchema", async () => {
    const courses = await loadCourses();
    expect(courses.map((c) => c.id)).toEqual([
      "en-de",
      "telc-b1-en-de",
      "einbuergerung-en-de",
      "en-es",
    ]);
    for (const course of courses) expect(() => CourseSchema.parse(course)).not.toThrow();
    expect(courses.map((c) => c.title)).toEqual([
      "German",
      "telc B1 Exam Prep",
      "Einbürgerungstest",
      "Spanish",
    ]);
  });

  it("names languages in English and falls back to the code", () => {
    expect(languageName("es")).toBe("Spanish");
    expect(languageName("zz")).toBe("zz");
  });
});
