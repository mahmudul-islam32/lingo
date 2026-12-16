import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./axe";
import {
  GERMAN_LESSON_1,
  germanLesson1,
  lessonUrl,
  nodeNamePattern,
  playLesson,
} from "./helpers/course";
import { seedHearts } from "./helpers/seed";
import { completeOnboarding } from "./onboarding-helpers";

/**
 * GAM-012 at 375 × 667, keyboard only: the Practice tab lists finished lessons and starts
 * them as free practice at 0 hearts (AC6–AC9, AC17); the Leagues tab is an honest state
 * with no leaderboard (AC10, AC11). Both pass axe (AC13) without horizontal scroll (AC14).
 *
 * The `/practice` and `/leagues` routes come from PLT-026 (dev-platform); until that
 * merges the specs skip with that reason instead of failing on a 404.
 */
test.use({ viewport: { width: 375, height: 667 } });

async function openTab(page: Page, path: "/practice" | "/leagues") {
  const response = await page.goto(path);
  test.skip(response?.status() === 404, `${path} is added by PLT-026`);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("Practice tab (GAM-012)", () => {
  test("AC 9 / DES-005 5.03, 5.04: with no finished lesson, the empty state first and 'Go to Learn' above the fold", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await openTab(page, "/practice");
    await expect(page.getByRole("heading", { level: 1, name: "Practice" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "No lessons to practise yet" }),
    ).toBeVisible();
    await expect(page.getByText("Finish your first lesson to practise it here.")).toBeVisible();
    const learn = page.getByRole("main").getByRole("link", { name: "Go to Learn" });
    await expect(learn).toHaveAttribute("href", "/");
    // 5.04: fully visible at 375 × 667, above the bottom nav, without scrolling.
    const box = (await learn.boundingBox())!;
    const navTop = (await page.getByRole("navigation", { name: "Main" }).boundingBox())!.y;
    expect(box.y + box.height).toBeLessThanOrEqual(navTop);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // 5.03: no Review row for a new learner; the topics row comes after the empty state.
    await expect(page.getByRole("link", { name: /^Review/ })).toHaveCount(0);
    const topics = page.getByRole("link", { name: /^Life in Germany/ });
    if (await topics.count()) {
      const t = (await topics.boundingBox())!;
      expect(t.y).toBeGreaterThan(box.y);
    }
    await expectNoHorizontalScroll(page);
    await expectNoSeriousA11yViolations(page);
  });

  test("AC 17: finish a lesson, open Practice, start it at 0 hearts and see the practice badge", async ({
    page,
  }) => {
    test.slow();
    await completeOnboarding(page);
    await page.getByRole("link", { name: nodeNamePattern(GERMAN_LESSON_1, "up next") }).click();
    await playLesson(page, germanLesson1());
    await expect(page.getByText("Lesson saved.")).toBeAttached();
    await page.goto("/");
    await seedHearts(page, 0);

    await openTab(page, "/practice");
    await expect(page.getByRole("img", { name: "Hearts: 0 of 5" })).toBeVisible();
    const practise = page.getByRole("link", { name: `Practise ${GERMAN_LESSON_1.title}` });
    await expect(practise).toBeVisible();
    const box = await practise.boundingBox();
    // DES-005 5.06: the soft "Practise" link is ≥ 44 px (min-h-11).
    expect(box!.height).toBeGreaterThanOrEqual(44);
    // 5.06: no "Unit 1 · Lesson 1" line; the unit list is labelled "Unit 1 · <title>".
    await expect(page.getByText(/^Unit 1 · Lesson 1$/)).toHaveCount(0);
    await expectNoHorizontalScroll(page);
    await expectNoSeriousA11yViolations(page);

    await practise.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(lessonUrl(GERMAN_LESSON_1.id));
    await expect(page.getByTestId("practice-badge")).toContainText("Practice");
  });
});

test.describe("Leagues tab (GAM-012)", () => {
  test("AC 10, 11: honest state, the learner's own weekly XP, no list or controls", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await openTab(page, "/leagues");
    // DES-005 5.08: a visible "Leagues" h1, the hero as an h2, the gold weekly-XP tile.
    await expect(page.getByRole("heading", { level: 1, name: "Leagues" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 2, name: "Leagues arrive with accounts" }),
    ).toBeVisible();
    await expect(page.getByText("Your XP this week")).toBeVisible();
    await expect(
      page.getByText("Your XP this week").locator("xpath=following-sibling::*[1]"),
    ).toHaveText(/^0$/);
    const content = page.getByTestId("leagues");
    await expect(content.getByRole("listitem")).toHaveCount(0);
    await expect(content.getByRole("link")).toHaveCount(0);
    await expect(content.getByRole("button")).toHaveCount(0);
    await expectNoHorizontalScroll(page);
    await expectNoSeriousA11yViolations(page);
  });
});
