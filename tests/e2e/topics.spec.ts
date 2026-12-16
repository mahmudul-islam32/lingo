import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./axe";
import { GERMAN, courseLessons, playLesson, readLesson } from "./helpers/course";
import { seedSettingsCourse } from "./helpers/seed";
import { completeOnboarding } from "./onboarding-helpers";

/**
 * GAM-016 at 375 × 667, keyboard only: Practice → "Life in Germany" → a topic → a Locked
 * row has no link → play the Up next lesson → back on `/topics` the count went up by 1
 * (AC19); plus the empty state on a course without topics (AC14) and axe in every state
 * the e2e can reach (AC18).
 *
 * The flow runs on the real en-de topics (`content/courses/en-de/topics.json`, CON-005).
 * FIX-019: it fails, never skips, when that file is missing or has no topic, so a broken
 * "Life in Germany" screen can't pass CI.
 */
test.use({ viewport: { width: 375, height: 667 } });

interface TopicJson {
  id: string;
  title: string;
  description: string;
  lessonIds: string[];
}

const TOPICS_FILE = path.join(process.cwd(), "content", "courses", "en-de", "topics.json");
const TOPICS_FILE_LABEL = "content/courses/en-de/topics.json";
/** `[]` when the file is missing; the flow test then fails naming the file (FIX-019). */
const TOPICS: TopicJson[] = existsSync(TOPICS_FILE)
  ? ((JSON.parse(readFileSync(TOPICS_FILE, "utf8")) as { topics?: TopicJson[] }).topics ?? [])
  : [];
const LESSONS = courseLessons(GERMAN);
const pathIndex = (id: string) => LESSONS.findIndex((lesson) => lesson.id === id);

/** "At the doctor's" (PD-086 #2), else the first topic. */
const TOPIC = TOPICS.find((t) => /doctor/i.test(t.title)) ?? TOPICS[0];

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/** Tabs until `target` has focus (keyboard only), failing after `max` presses. */
async function tabTo(page: Page, target: Locator, max = 40) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

/** Stores a completed LessonResult for each lesson (IndexedDB `polyglow`, `lessonResults`). */
async function seedCompletedLessons(page: Page, lessons: { unitId: string; lessonId: string }[]) {
  await page.evaluate(
    (lessons) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("polyglow");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction("lessonResults", "readwrite");
          const store = tx.objectStore("lessonResults");
          const end = Date.now() - 60 * 60 * 1000;
          lessons.forEach(({ unitId, lessonId }, index) => {
            const completed = new Date(end - (lessons.length - index) * 60_000);
            const started = new Date(completed.getTime() - 120_000);
            const pad = (n: number) => String(n).padStart(2, "0");
            store.put({
              id: crypto.randomUUID(),
              courseId: "en-de",
              unitId,
              lessonId,
              startedAt: started.toISOString(),
              completedAt: completed.toISOString(),
              durationMs: 120_000,
              exerciseCount: 12,
              firstTryCorrectCount: 12,
              mistakeCount: 0,
              skippedCount: 0,
              accuracy: 1,
              perfect: true,
              xp: { base: 10, perfectBonus: 5 },
              xpEarned: 15,
              heartsLost: 0,
              localDate: `${completed.getFullYear()}-${pad(completed.getMonth() + 1)}-${pad(completed.getDate())}`,
              timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            });
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    lessons,
  );
  await page.reload();
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const topicButton = (page: Page, title: string) =>
  page.getByRole("button", {
    name: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
  });

test.describe("Life in Germany topics (GAM-016)", () => {
  test("AC19: Practice → topic → Locked has no link → play Up next → count +1", async ({
    page,
  }) => {
    expect(
      TOPIC,
      `${TOPICS_FILE_LABEL} is missing or has no topic: the Topics flow needs the real data`,
    ).toBeDefined();
    test.slow(); // onboarding + a full lesson + axe in several states
    const topic = TOPIC!;
    // The topic's first lesson in path order becomes the frontier: every path lesson before
    // it is stored as completed. Its later lessons are then Locked (PD-064).
    const ordered = [...topic.lessonIds].sort((a, b) => pathIndex(a) - pathIndex(b));
    const upNextId = ordered[0]!;
    const lockedId = ordered[1]!;
    const upNext = LESSONS[pathIndex(upNextId)]!;
    const locked = LESSONS[pathIndex(lockedId)]!;
    const total = topic.lessonIds.filter((id) => pathIndex(id) >= 0).length;

    await completeOnboarding(page);
    await seedCompletedLessons(
      page,
      LESSONS.slice(0, pathIndex(upNextId)).map((l) => ({ unitId: l.unit.id, lessonId: l.id })),
    );

    // Practice → Life in Germany (AC1), keyboard only.
    await page.goto("/practice");
    // DES-005: a ListRow named by its visible text.
    const card = page.getByRole("link", {
      name: `Life in Germany ${TOPICS.length} topics for everyday situations`,
    });
    await expect(card).toBeVisible();
    await tabTo(page, card);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/topics$/);
    await expect(page.getByRole("heading", { level: 1, name: "Life in Germany" })).toBeVisible();
    await expect(page.getByRole("button", { name: /\d+ of \d+ done$/ })).toHaveCount(TOPICS.length);
    await expectNoHorizontalScroll(page);
    await expectNoSeriousA11yViolations(page); // collapsed

    // Open the topic (AC4).
    const button = topicButton(page, topic.title);
    await expect(button).toContainText(`0 of ${total} done`);
    await tabTo(page, button);
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator(`[id="${await button.getAttribute("aria-controls")}"]`);
    await expect(panel).toBeVisible();
    const box = await button.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(48);
    await expectNoHorizontalScroll(page);
    await expectNoSeriousA11yViolations(page); // expanded

    // AC8: a Locked row is no link and not focusable.
    const lockedRow = panel.locator(`[data-lesson="${lockedId}"]`);
    await expect(lockedRow).toHaveAttribute("data-state", "locked");
    await expect(lockedRow).toContainText("Locked");
    await expect(lockedRow.getByRole("link")).toHaveCount(0);
    await expect(lockedRow.locator("a, button, [tabindex]")).toHaveCount(0);
    await expect(lockedRow).toContainText(
      new RegExp(
        `${escapeRegExp(locked.title)}\\s*,\\s*${locked.unit.level} · Unit \\d+\\s*,\\s*Locked`,
      ),
    );

    // AC17: with the last topic open too, scrolled to the very end, the bottom nav doesn't
    // cover its last lesson row.
    const lastTopic = page.getByRole("button", { name: /\d+ of \d+ done$/ }).last();
    if ((await lastTopic.getAttribute("aria-expanded")) === "false") {
      await lastTopic.press("Enter");
    }
    const lastPanel = page.locator(`[id="${await lastTopic.getAttribute("aria-controls")}"]`);
    const lastRow = lastPanel.locator("li").last();
    await expect(lastRow).toBeVisible();
    await page.evaluate(() => {
      for (const el of [document.scrollingElement, document.querySelector("main")]) {
        if (el) el.scrollTop = el.scrollHeight;
      }
    });
    const navBox = await page.getByRole("navigation", { name: "Main" }).boundingBox();
    const lastBox = await lastRow.boundingBox();
    expect(lastBox!.y + lastBox!.height).toBeLessThanOrEqual(navBox!.y + 0.5);
    await expectNoHorizontalScroll(page);

    // AC7: the Up next row opens the same /lesson/<id> URL as the path.
    const upNextLink = panel.getByRole("link", { name: /,\s*Up next$/ });
    await expect(upNextLink).toHaveAttribute("href", `/lesson/${upNextId}`);
    await expect(upNextLink).toContainText(upNext.title);
    const linkBox = await upNextLink.boundingBox();
    expect(linkBox!.height).toBeGreaterThanOrEqual(48);
    await tabTo(page, upNextLink);
    await page.keyboard.press("Enter");
    await playLesson(page, readLesson("en-de", upNextId), { keyboard: true });
    await page.getByRole("button", { name: "Continue" }).press("Enter");
    await expect(page).toHaveURL(/\/$/);

    // Back to /topics without a reload (AC11): the count went up by 1.
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Practice" })
      .press("Enter");
    await expect(page).toHaveURL(/\/practice$/);
    await card.press("Enter");
    await expect(page).toHaveURL(/\/topics$/);
    await expect(topicButton(page, topic.title)).toContainText(`1 of ${total} done`);
    await topicButton(page, topic.title).press("Enter");
    await expect(page.locator(`[data-lesson="${upNextId}"]`).first()).toHaveAttribute(
      "data-state",
      "done",
    );

    // AC8: a locked lesson's URL still redirects to Learn (existing behaviour).
    const stillLocked = ordered.find(
      (id) => pathIndex(id) > pathIndex(upNextId) + 1 && pathIndex(id) >= 0,
    );
    if (stillLocked) {
      await page.goto(`/lesson/${stillLocked}`);
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByText("Finish the earlier lessons first.")).toBeVisible();
    }
  });

  test("AC14, AC2: a course without topics: no Practice card, /topics shows the empty state", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await seedSettingsCourse(page, "en-es");
    await page.goto("/practice");
    await expect(page.getByRole("heading", { level: 1, name: "Practice" })).toBeVisible();
    // DES-005 5.03: a new learner sees the empty state; no Review row, no topics row.
    await expect(page.getByText("Finish your first lesson to practise it here.")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Life in Germany/ })).toHaveCount(0);

    await page.goto("/topics");
    await expect(page.getByRole("heading", { level: 1, name: "Life in Germany" })).toBeVisible();
    await expect(page.getByText("There are no topics for this course yet.")).toBeVisible();
    const back = page.getByRole("link", { name: "Back to Practice" });
    await expect(back).toHaveAttribute("href", "/practice");
    await expectNoHorizontalScroll(page);
    await expectNoSeriousA11yViolations(page);
    await tabTo(page, back);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/practice$/);
  });
});
