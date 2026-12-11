import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./axe";
import {
  answerWrong,
  GERMAN,
  GERMAN_LAST_FIRST_LEVEL_LESSON,
  GERMAN_LESSONS,
  GERMAN_LESSON_1,
  germanLesson1,
  lessonUrl,
  nodeNamePattern,
  playLesson,
  unitNamePattern,
} from "./helpers/course";
import { seedHearts } from "./helpers/seed";
import { closeToday, expectCourseAndLevel, openToday } from "./learn-helpers";
import { completeOnboarding } from "./onboarding-helpers";

/**
 * PLT-009: the v0.3.0 loop on Learn and in the lesson route at the mobile size
 * (375 × 667). Learn = GamificationTopBar (course and level chips, Today popover with
 * StreakLumi, DailyGoalRing and the goal plan; DES-004-FU / PD-098), SkillPath; lessons run in HeartsLessonPlayer. Since PLT-024 with the German
 * course (en-de); ids, titles and answers come from `content/courses/en-de`.
 */
test.use({ viewport: { width: 375, height: 667 } });

const UNIT_1 = GERMAN.units[0]!;
const LESSON_1 = GERMAN_LESSON_1;
const LESSON_2 = GERMAN_LESSONS[1]!;
const LESSON_3 = GERMAN_LESSONS[2]!;
const LAST_LESSON = GERMAN_LAST_FIRST_LEVEL_LESSON;
// DES-004 4.10: a completed node is a button that opens the "Start again" popover.
const lesson1 = (page: Page, state: "up next" | "completed") =>
  page.getByRole(state === "completed" ? "button" : "link", {
    name: nodeNamePattern(LESSON_1, state),
  });

const LOCKED_TOAST = "Finish the earlier lessons first.";

const OUT_OF_HEARTS = "You're out of hearts";

const topBar = (page: Page) => page.getByRole("region", { name: "Your progress" });
const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/** The skill path sets `data-auto-scroll="settled"` once its load-time scroll is over. */
async function expectPathScrollSettled(page: Page) {
  await expect(page.locator('[data-auto-scroll="settled"]')).toHaveCount(1);
}

/**
 * FIX-009: after the load-time auto-scroll, the current level's header card is not left
 * half under the sticky top bar, and the up-next node is fully visible between the bar
 * and the bottom nav.
 */
async function expectHeaderClearOfTopBar(page: Page, level: string, upNext: Locator) {
  await expect(page.locator('[data-auto-scroll="settled"]')).toHaveCount(1);
  const bar = (await page.getByRole("region", { name: "Your progress" }).boundingBox())!;
  // DES-004: the current level has no header card; its first unit banner is the header.
  const header = (await page
    .locator(`section[data-level="${level}"] [data-path-header]`)
    .first()
    .boundingBox())!;
  const barBottom = bar.y + bar.height;
  const hidden = header.y + header.height <= barBottom + 1;
  expect(hidden || header.y >= barBottom - 1, "header straddles the top bar").toBe(true);
  const node = (await upNext.boundingBox())!;
  const navTop = (await page.getByRole("navigation", { name: "Main" }).boundingBox())!.y;
  expect(node.y).toBeGreaterThanOrEqual(barBottom - 1);
  expect(node.y + node.height).toBeLessThanOrEqual(navTop + 1);
}

/** Scroll position and the top bar / first unit heading unchanged across two frames. */
async function expectLayoutStable(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        const snapshot = () => {
          const unit = document.querySelector("[data-unit] h2, [data-unit] h3");
          const bar = document.querySelector('[aria-label="Your progress"]');
          return JSON.stringify([
            window.scrollY,
            unit?.getBoundingClientRect().top ?? null,
            bar?.getBoundingClientRect().bottom ?? null,
          ]);
        };
        const before = snapshot();
        await frame();
        await frame();
        return snapshot() === before;
      }),
    )
    .toBe(true);
}

test.describe("Learn with the gamification loop (PLT-009)", () => {
  test("AC 10 loop: onboarding (goal 20), Lesson 1 all correct, results, then Learn updated", async ({
    page,
  }) => {
    test.slow(); // onboarding + a full 12-exercise lesson + axe
    // AC 5: "Start learning" goes straight to Lesson 1 (keyboard for the choices).
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Get started" }).press("Enter");
    await expect(page.getByRole("radio", { name: "German" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await page.getByRole("button", { name: "Continue" }).press("Enter");
    await page.getByRole("button", { name: "Continue" }).press("Enter"); // PLT-025: start level A1
    await page.getByRole("radio", { name: "Regular 20 XP" }).click();
    await page.getByRole("button", { name: "Start learning" }).press("Enter");
    await expect(page).toHaveURL(lessonUrl(LESSON_1.id));

    // AC 3: hearts in the lesson (HeartsLessonPlayer), then the LES-008/LES-010 results.
    await expect(page.getByTestId("lesson-hearts-meter")).toBeVisible();
    await expect(page.getByRole("img", { name: "Hearts: 5 of 5" })).toBeVisible();
    await playLesson(page, germanLesson1());
    // FIX-010: the gold pill shows only the perfect-lesson line; the streak is in the stats row.
    await expect(page.getByTestId("celebration-banner")).toHaveText("Perfect lesson! +5 bonus XP");
    const stats = page.getByRole("list", { name: "Lesson stats" });
    await expect(stats.getByRole("listitem").nth(0)).toContainText("15");
    await expect(stats.getByRole("listitem").nth(3)).toContainText("Streak started!");
    await expect(stats.getByRole("listitem").nth(3)).toContainText("1 day");
    await expect(stats.getByRole("listitem").nth(4)).toContainText("Daily goal");
    await expect(stats.getByRole("listitem").nth(4)).toContainText("15 / 20 XP");

    // AC 6: "Continue" lands on Learn with the new values, no reload.
    await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));
    await page.getByRole("button", { name: "Continue" }).press("Enter");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("img", { name: /^Streak: 1 day/ })).toBeVisible();
    await expect(page.getByRole("img", { name: "Total XP: 15" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hearts: 5 of 5" })).toBeVisible();
    // PD-098: the 80 px daily-goal ring is in the Today popover.
    const today = await openToday(page);
    await expect(today.getByRole("progressbar", { name: "Daily goal" })).toBeVisible();
    await closeToday(page);
    // DES-004 FU-2: the daily goal is also on the top bar's Today button.
    await expect(page.getByTestId("today-button")).toHaveAccessibleName(
      "Daily goal 15 / 20 XP. Open Today",
    );
    await expect(lesson1(page, "completed")).toBeVisible();
    await expect(
      page.getByRole("link", { name: nodeNamePattern(LESSON_2, "up next") }),
    ).toBeVisible();
    await expect(page.getByText(`1 of ${UNIT_1.lessons.length} lessons completed`)).toBeVisible();
    // PLT-024 AC 9 per PD-098: the course and level chips replace the "German · A1" caption.
    await expectCourseAndLevel(page, "German", "A1");
    expect(
      await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload),
    ).toBe(true);

    // AC 8: mid-unit Learn.
    await expectNoSeriousA11yViolations(page);
  });

  test("AC 10 out of hearts: 1 heart, a wrong answer, then 0 hearts on Learn and the dialog", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await seedHearts(page, 1);
    await expect(page.getByRole("button", { name: "Hearts: 1 of 5" })).toBeVisible();

    await lesson1(page, "up next").click();
    await expect(page).toHaveURL(lessonUrl(LESSON_1.id));
    await answerWrong(page, germanLesson1().exercises[0]!);
    const heading = page.getByRole("heading", { level: 1, name: OUT_OF_HEARTS });
    await expect(heading).toBeVisible();
    await expect(heading).toBeFocused();
    // AC 8: the out-of-hearts screen.
    await expectNoSeriousA11yViolations(page);

    await page.getByRole("link", { name: "Back to Learn" }).press("Enter");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("button", { name: "Hearts: 0 of 5" })).toBeVisible();
    // AC 8: Learn at 0 hearts.
    await expectNoSeriousA11yViolations(page);

    // Activating Lesson 1 (keyboard) opens the dialog instead of the lesson.
    await page.getByRole("button", { name: nodeNamePattern(LESSON_1, "up next") }).press("Enter");
    const dialog = page.getByRole("dialog", { name: OUT_OF_HEARTS });
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await dialog.getByRole("button", { name: "OK" }).press("Enter");
    await expect(dialog).toHaveCount(0);
  });

  test("AC 4 locked deep link: Lesson 3's URL as a new learner lands on Learn with a toast", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await page.goto(`/lesson/${LESSON_3.id}`);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(LOCKED_TOAST)).toBeVisible();
    await expect(page.getByTestId("exercise-area")).toHaveCount(0);
    await expect(lesson1(page, "up next")).toBeVisible();

    // Available lessons still open; unknown ids still 404.
    await page.goto(`/lesson/${LESSON_1.id}`);
    await expect(
      page.getByTestId("exercise-area").getByRole("heading", { level: 2 }),
    ).toBeVisible();
    const response = await page.goto("/lesson/not-a-lesson");
    expect(response?.status()).toBe(404);
  });

  test("AC 1, 8, 9: new learner at 375 × 667: order, fit, sticky top bar, axe", async ({
    page,
  }) => {
    await completeOnboarding(page);
    const lastNode = page.getByRole("button", { name: nodeNamePattern(LAST_LESSON, "locked") });
    await expect(lastNode).toBeVisible();

    // UX empty state: 0-day streak, 0 XP, 5 hearts, "0 / 20 XP", Lesson 1 up next.
    await expect(page.getByRole("img", { name: "Streak: 0 days" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Total XP: 0" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hearts: 5 of 5" })).toBeVisible();
    // DES-004 FU-2: the daily goal is also on the top bar's Today button.
    await expect(page.getByTestId("today-button")).toHaveAccessibleName(
      "Daily goal 0 / 20 XP. Open Today",
    );
    await expect(lesson1(page, "up next")).toBeVisible();

    // AC 1: one h1; top bar, then the path (DES-004-FU). (The path scrolls its next
    // lesson into view on load; measure from the top.)
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    // FIX-006: wait for that smooth scroll to finish (the path's deterministic signal)
    // so it can't move the page again while the layout is measured.
    await expectPathScrollSettled(page);
    await expectHeaderClearOfTopBar(page, "A1", lesson1(page, "up next"));
    await expect
      .poll(() =>
        page.evaluate(() => {
          window.scrollTo({ top: 0, behavior: "instant" });
          return window.scrollY;
        }),
      )
      .toBe(0);
    // And the layout itself holds still across two animation frames before measuring.
    await expectLayoutStable(page);
    const bar = (await topBar(page).boundingBox())!;
    const unit = (await page
      .getByRole("heading", { name: unitNamePattern(UNIT_1) })
      .boundingBox())!;
    // DES-004-FU: the bar is flush with the top, the unit banner follows it directly.
    expect(Math.abs(bar.y)).toBeLessThan(1);
    expect(bar.y + bar.height).toBeLessThanOrEqual(unit.y);
    await expect(page.getByTestId("streak-lumi")).toHaveCount(0);

    // AC 9: no horizontal scrolling; the top bar stays while the path scrolls; the last
    // node clears the bottom nav.
    await expectNoHorizontalScroll(page);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          window.scrollTo({ top: max, behavior: "instant" });
          return max > 0 && Math.abs(window.scrollY - max) <= 1;
        }),
      )
      .toBe(true);
    await expect(topBar(page)).toBeInViewport();
    const stuck = (await topBar(page).boundingBox())!;
    expect(stuck.y).toBeLessThanOrEqual(1);
    const navBox = (await nav(page).boundingBox())!;
    const lastBox = (await lastNode.boundingBox())!;
    expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(navBox.y);

    // AC 8: new learner.
    await expectNoSeriousA11yViolations(page);
  });
});
