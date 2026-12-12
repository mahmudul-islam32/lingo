import { expect, test, type Page } from "@playwright/test";
import { GERMAN_LESSON_1, germanLesson1, nodeNamePattern, playLesson } from "./helpers/course";
import { completeOnboarding } from "./onboarding-helpers";

/**
 * DES-009 (WCAG 1.4.10 Reflow): at 200 % zoom a 375 px phone is a 188 × 406 CSS px
 * viewport. The welcome step, Profile and Learn must not scroll sideways, onboarding
 * completes, and every bottom-nav tab is a ≥ 44 px target that keeps its name.
 */
test.use({ viewport: { width: 188, height: 406 }, locale: "en-US" });

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test("welcome step has no horizontal overflow at 188 × 406 (9.7)", async ({ page }) => {
  await page.goto("/onboarding");
  const wordmark = page.getByTestId("wordmark");
  await expect(wordmark).toBeVisible();
  await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  // The wordmark wraps inside the viewport instead of pushing past it.
  expect((await wordmark.boundingBox())!.width).toBeLessThanOrEqual(188);
});

test.describe("after onboarding at 188 px", () => {
  test.beforeEach(async ({ page }) => {
    await completeOnboarding(page);
  });

  for (const [name, path] of [
    ["Profile", "/profile"],
    ["Learn", "/"],
  ] as const) {
    test(`${name} (${path}) has no horizontal overflow at 188 × 406`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const nav = page.getByRole("navigation", { name: "Main" });
      await expect(nav).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

      const tabs = nav.getByRole("link");
      await expect(tabs).toHaveCount(4);
      // Below 240 px the labels are visually hidden but still name the tabs.
      for (const label of ["Learn", "Practice", "Leagues", "Profile"]) {
        await expect(nav.getByRole("link", { name: label, exact: true })).toHaveCount(1);
      }
      for (const tab of await tabs.all()) {
        const box = (await tab.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        // The visible label fits its tab (no overlap with the neighbour).
        const fits = await tab.evaluate((el) => el.scrollWidth <= el.clientWidth);
        expect(fits).toBe(true);
      }
    });
  }
});

test("Practice with a finished lesson has no horizontal overflow at 188 × 406 (9.18)", async ({
  page,
}) => {
  // Play lesson 1 at phone size, then look at Practice at 200 % zoom.
  await page.setViewportSize({ width: 375, height: 812 });
  await completeOnboarding(page);
  await page.getByRole("link", { name: nodeNamePattern(GERMAN_LESSON_1, "up next") }).click();
  await playLesson(page, germanLesson1());
  await expect(page.getByText("Lesson saved.")).toBeAttached();
  await page.setViewportSize({ width: 188, height: 406 });
  await page.goto("/practice");
  const practise = page.getByRole("link", { name: /^Practise / }).first();
  await expect(practise).toBeVisible();
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  // The button sits on its own line inside the row and is fully on screen.
  const box = (await practise.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(188);
  expect(box.height).toBeGreaterThanOrEqual(44);
});
