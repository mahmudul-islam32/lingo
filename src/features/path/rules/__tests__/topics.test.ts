import { describe, expect, it } from "vitest";
import type { CefrLevel, Course, PathNode, Slug, Topic } from "@/contracts";
import {
  GERMAN_FIXTURE_TOPICS,
  GERMAN_TOPICS_FIXTURE_COURSE,
} from "@/lib/content/__fixtures__/german-topics-fixture";
import {
  buildPathSections,
  buildTopicViews,
  computePathNodes,
  findFrontier,
  isTopicLessonPlayable,
  startLessonIndex,
  type TopicLessonState,
} from "..";
import { allLessonIds, makeLevelCourse } from "./level-fixtures";

const COURSE = GERMAN_TOPICS_FIXTURE_COURSE;
const TOPICS = GERMAN_FIXTURE_TOPICS.topics;

/** Builds the view exactly as the screen does: the path's nodes, then the topics. */
function view(course: Course, topics: readonly Topic[], done: Slug[], startLevel?: CefrLevel) {
  const nodes = computePathNodes(course, done, null, startLevel);
  return { nodes, topics: buildTopicViews(course, topics, nodes, startLevel) };
}

/** What Learn shows for a node: the same mapping the path's `pathNodeDisplay` gives. */
function learnState(
  course: Course,
  nodes: readonly PathNode[],
  id: Slug,
  startLevel?: CefrLevel,
): TopicLessonState {
  const node = nodes.find((n) => n.lessonId === id)!;
  const frontier = findFrontier(nodes, startLessonIndex(course, startLevel))?.lessonId;
  if (node.state === "completed") return "done";
  if (node.state === "locked") return "locked";
  return node.lessonId === frontier ? "up_next" : "open";
}

const statesOf = (topics: ReturnType<typeof view>["topics"]) =>
  topics.map((t) => t.lessons.map((l) => [l.lesson.id, l.state] as const));

describe("buildTopicViews (GAM-016 AC5, AC6, AC9, AC10)", () => {
  const PROGRESS: { name: string; done: Slug[]; startLevel?: CefrLevel }[] = [
    { name: "nothing done", done: [] },
    { name: "start level A2", done: [], startLevel: "A2" },
    {
      name: "mid-A1 (2 done, one out of order)",
      done: ["de-a1-u01-l1-hallo", "de-a1-u02-l1-brot"],
    },
  ];

  it.each(PROGRESS)(
    "AC6: every topic lesson's state equals its path node's state ($name)",
    ({ done, startLevel }) => {
      const { nodes, topics } = view(COURSE, TOPICS, done, startLevel);
      for (const topic of topics) {
        for (const lesson of topic.lessons) {
          expect(lesson.node).toBe(nodes.find((n) => n.lessonId === lesson.lesson.id));
          expect(lesson.state).toBe(learnState(COURSE, nodes, lesson.lesson.id, startLevel));
        }
      }
    },
  );

  it("AC6: mid-A1 with 7 done on a larger course matches the path too", () => {
    const course = makeLevelCourse({ A1: 3, A2: 2 }, 4);
    const ids = allLessonIds(course);
    const topics: Topic[] = [
      { id: "mixed", title: "Mixed", description: "d", lessonIds: [ids[0]!, ids[6]!, ids[7]!] },
      { id: "later", title: "Later", description: "d", lessonIds: [ids[8]!, ids[14]!, ids[2]!] },
    ];
    const { nodes, topics: views } = view(course, topics, ids.slice(0, 7));
    expect(statesOf(views)).toEqual([
      [
        [ids[0], "done"],
        [ids[6], "done"],
        [ids[7], "up_next"],
      ],
      [
        [ids[8], "locked"],
        [ids[14], "locked"],
        [ids[2], "done"],
      ],
    ]);
    for (const lesson of views.flatMap((t) => t.lessons)) {
      expect(lesson.state).toBe(learnState(course, nodes, lesson.lesson.id));
    }
  });

  it("AC5: nothing done: the first lesson is up next, the rest locked", () => {
    expect(statesOf(view(COURSE, TOPICS, []).topics)).toEqual([
      [
        ["de-a1-u01-l1-hallo", "up_next"],
        ["de-a1-u01-l2-wie-geht-s", "locked"],
        ["de-a1-u02-l2-bitte", "locked"],
      ],
      [
        ["de-a1-u02-l1-brot", "locked"],
        ["de-a2-u01-l1-im-supermarkt", "locked"],
        ["de-a2-u01-l2-was-kostet-das", "locked"],
      ],
    ]);
  });

  it("AC5: start level A2: A1 lessons are Open, the first A2 lesson is Up next (PD-064)", () => {
    expect(statesOf(view(COURSE, TOPICS, [], "A2").topics)).toEqual([
      [
        ["de-a1-u01-l1-hallo", "open"],
        ["de-a1-u01-l2-wie-geht-s", "open"],
        ["de-a1-u02-l2-bitte", "open"],
      ],
      [
        ["de-a1-u02-l1-brot", "open"],
        ["de-a2-u01-l1-im-supermarkt", "up_next"],
        ["de-a2-u01-l2-was-kostet-das", "locked"],
      ],
    ]);
  });

  it("AC5: level and unit number come from the path (unit numbered within its level)", () => {
    const [meeting, food] = view(COURSE, TOPICS, []).topics;
    expect(meeting!.lessons.map((l) => [l.level, l.unitNumber])).toEqual([
      ["A1", 1],
      ["A1", 1],
      ["A1", 2],
    ]);
    expect(food!.lessons.map((l) => [l.level, l.unitNumber])).toEqual([
      ["A1", 2],
      ["A2", 1],
      ["A2", 1],
    ]);
    expect(food!.lessons[1]!.lesson.title).toBe("At the Supermarket");
  });

  it("AC9: counts only completed lessons; a lesson in 2 topics counts in both", () => {
    const topics: Topic[] = [
      ...TOPICS,
      {
        id: "bakery",
        title: "Bakery",
        description: "d",
        lessonIds: ["de-a1-u02-l1-brot", "de-a1-u02-l2-bitte", "de-a1-u01-l1-hallo"],
      },
    ];
    const views = view(COURSE, topics, ["de-a1-u01-l1-hallo", "de-a1-u02-l1-brot"]).topics;
    expect(views.map((t) => [t.topic.id, t.done, t.total])).toEqual([
      ["meeting-people", 1, 3],
      ["food-and-shopping", 1, 3],
      ["bakery", 2, 3],
    ]);
  });

  it("AC9: an up-next or open lesson is not counted as done", () => {
    const views = view(COURSE, TOPICS, [], "A2").topics;
    expect(views.map((t) => t.done)).toEqual([0, 0]);
  });

  it("AC10: ids not in the course are dropped silently and the total shrinks", () => {
    const topics: Topic[] = [
      {
        id: "ghosts",
        title: "Ghosts",
        description: "d",
        lessonIds: ["de-a1-u01-l1-hallo", "not-a-lesson", "de-a1-u02-l1-brot"],
      },
    ];
    const [ghosts] = view(COURSE, topics, ["de-a1-u01-l1-hallo"]).topics;
    expect(ghosts!.lessons.map((l) => l.lesson.id)).toEqual([
      "de-a1-u01-l1-hallo",
      "de-a1-u02-l1-brot",
    ]);
    expect([ghosts!.done, ghosts!.total]).toEqual([1, 2]);
  });

  it("keeps the data's topic and lesson order, not the path order", () => {
    const topics: Topic[] = [
      {
        id: "b",
        title: "B",
        description: "d",
        lessonIds: ["de-a2-u01-l1-im-supermarkt", "de-a1-u01-l1-hallo", "de-a1-u02-l1-brot"],
      },
      TOPICS[0]!,
    ];
    const views = view(COURSE, topics, []).topics;
    expect(views.map((t) => t.topic.id)).toEqual(["b", "meeting-people"]);
    expect(views[0]!.lessons.map((l) => l.lesson.id)).toEqual(topics[0]!.lessonIds);
  });

  it("a course without levels labels units by course number and level null", () => {
    const course = makeLevelCourse({ A1: 2 }, 2);
    const noLevels: Course = {
      id: course.id,
      title: course.title,
      learningLanguage: course.learningLanguage,
      knownLanguage: course.knownLanguage,
      version: course.version,
      units: course.units.map((unit) => ({
        id: unit.id,
        title: unit.title,
        lessons: unit.lessons,
      })),
    };
    const ids = allLessonIds(noLevels);
    const topics: Topic[] = [
      { id: "t", title: "T", description: "d", lessonIds: [ids[3]!, ids[0]!, ids[1]!] },
    ];
    const [t] = view(noLevels, topics, []).topics;
    expect(t!.lessons.map((l) => [l.level, l.unitNumber, l.state])).toEqual([
      [null, 2, "locked"],
      [null, 1, "up_next"],
      [null, 1, "locked"],
    ]);
  });

  it("no topics: an empty list", () => {
    expect(buildTopicViews(COURSE, [], computePathNodes(COURSE, [], null))).toEqual([]);
  });

  it("uses the same sections the path renders", () => {
    // Sanity: every lesson of the course has a path entry, so nothing is dropped by mistake.
    const nodes = computePathNodes(COURSE, [], null);
    const entries = buildPathSections(COURSE, nodes).flatMap((s) =>
      s.units.flatMap((u) => u.lessons),
    );
    expect(entries).toHaveLength(allLessonIds(COURSE).length);
  });

  it("isTopicLessonPlayable: only locked is not playable (AC7, AC8)", () => {
    expect((["done", "up_next", "open", "locked"] as const).map(isTopicLessonPlayable)).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });
});
