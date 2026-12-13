import { describe, expect, it } from "vitest";
import {
  courseChip,
  courseEyebrowPrefix,
  courseLanguageOf,
  isSpecialCourse,
  languageName,
} from "../course-chip";

describe("courseChip (GAM-012 AC1)", () => {
  it("German course: 'DE', read as 'Course: German'", () => {
    expect(courseChip("en-de")).toEqual({ code: "DE", label: "Course: German" });
  });

  it("Spanish course: 'ES'", () => {
    expect(courseChip("en-es")).toEqual({ code: "ES", label: "Course: Spanish" });
  });

  it("uses the part after the last dash, lower-cased", () => {
    expect(courseLanguageOf("en-DE")).toBe("de");
    expect(courseLanguageOf("pt-br-fr")).toBe("fr");
  });

  it("an id without a dash shows its first two letters", () => {
    expect(courseLanguageOf("german")).toBe("ge");
  });

  it("an unknown language keeps the code as the label", () => {
    expect(languageName("zz")).toBeNull();
    expect(courseChip("en-zz")).toEqual({ code: "ZZ", label: "Course: ZZ" });
  });

  it("an invalid tag never throws", () => {
    expect(languageName("!!")).toBeNull();
  });
});

describe("special courses (GAM-017, PD-100)", () => {
  // Titles and languages as in content/courses/*/course.json on main.
  const COURSES = {
    "en-de": { title: "German", learningLanguage: "de" },
    "en-es": { title: "Spanish", learningLanguage: "es" },
    "telc-b1-en-de": { title: "telc B1 Exam Prep", learningLanguage: "de" },
    "einbuergerung-en-de": { title: "Einbürgerungstest", learningLanguage: "de" },
  } as const;

  it("a course is special when its title isn't its learning language's English name", () => {
    expect(isSpecialCourse(COURSES["en-de"])).toBe(false);
    expect(isSpecialCourse(COURSES["en-es"])).toBe(false);
    expect(isSpecialCourse(COURSES["telc-b1-en-de"])).toBe(true);
    expect(isSpecialCourse(COURSES["einbuergerung-en-de"])).toBe(true);
  });

  it("eyebrow prefix: the course title on special courses, none on general ones", () => {
    expect(courseEyebrowPrefix(COURSES["telc-b1-en-de"])).toBe("telc B1 Exam Prep");
    expect(courseEyebrowPrefix(COURSES["einbuergerung-en-de"])).toBe("Einbürgerungstest");
    expect(courseEyebrowPrefix(COURSES["en-de"])).toBeNull();
    expect(courseEyebrowPrefix(COURSES["en-es"])).toBeNull();
    expect(courseEyebrowPrefix(undefined)).toBeNull();
  });

  it("chip name: the course title with data, the language without (AC 7, 8)", () => {
    expect(courseChip("telc-b1-en-de", COURSES["telc-b1-en-de"]).label).toBe(
      "Course: telc B1 Exam Prep",
    );
    expect(courseChip("einbuergerung-en-de", COURSES["einbuergerung-en-de"]).label).toBe(
      "Course: Einbürgerungstest",
    );
    expect(courseChip("en-de", COURSES["en-de"]).label).toBe("Course: German");
    expect(courseChip("en-es", COURSES["en-es"]).label).toBe("Course: Spanish");
    // Loading or load error: the language fallback; the visible code never changes (AC 9).
    expect(courseChip("telc-b1-en-de")).toEqual({ code: "DE", label: "Course: German" });
    expect(courseChip("telc-b1-en-de", null)).toEqual({ code: "DE", label: "Course: German" });
    expect(courseChip("telc-b1-en-de", COURSES["telc-b1-en-de"]).code).toBe("DE");
  });
});
