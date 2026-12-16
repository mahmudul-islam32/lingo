import { expect, test, type Page } from "@playwright/test";
import { GERMAN_LESSON_1, germanLesson1, nodeNamePattern, playLesson } from "./helpers/course";
import { completeOnboarding } from "./onboarding-helpers";

/**
 * DES-009 (WCAG 1.4.10 Reflow): at 200 % zoom a 375 px phone is a 188 × 406 CSS px
 * viewport. The welcome step, Profile and Learn must not scroll sideways, onboarding
 * completes, and every bottom-nav tab is a ≥ 44 px target that keeps its name.
 */
test.use({ viewport: { width: 188, height: 406 }, locale: "en-US" });

/**
 * FIX-020: visible text in `main` that ends past main's content box (its padding edge).
 * Font metrics differ between Chromium builds, so text spilling into the 16 px padding
 * can turn into horizontal scroll elsewhere; this catches it independent of the font.
 */
async function textPastContentBox(page: Page): Promise<string[]> {
  return page.getByRole("main").evaluate((main) => {
    const box = main.getBoundingClientRect();
    const limit = box.right - parseFloat(getComputedStyle(main).paddingRight);
    const out: string[] = [];
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!node.textContent?.trim() || !parent || parent.closest(".sr-only")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of Array.from(range.getClientRects())) {
        if (rect.width > 0 && rect.right > limit + 0.5) {
          out.push(`"${node.textContent.trim()}" ends at ${rect.right.toFixed(1)} > ${limit}`);
        }
      }
    }
    return out;
  });
}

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

test("DES-006 6.O15: every onboarding step reflows at 188 × 406", async ({ page }) => {
  await page.goto("/onboarding");
  await expect(page.getByTestId("welcome-hero")).toBeVisible();
  // The 192 px halo shrinks to 128 px under 240 px.
  const halo = page.getByTestId("welcome-hero").locator("> div");
  expect((await halo.boundingBox())!.width).toBe(128);
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page.getByRole("radio", { name: "German" })).toBeVisible();
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  const back = (await page.getByRole("button", { name: "Back" }).boundingBox())!;
  expect(back.width).toBe(44);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("radio", { name: "A1 · Beginner" })).toBeVisible();
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: "Regular 20 XP" }).click();
  await expect(page.getByTestId("goal-minutes")).toHaveText("About 10 minutes a day");
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  // The footer button is reachable by scrolling.
  await page.getByRole("button", { name: "Start learning" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Start learning" })).toBeInViewport();
});

test.describe("after onboarding at 188 px", () => {
  test.beforeEach(async ({ page }) => {
    await completeOnboarding(page);
  });

  test("goal-date dialog: the close button never covers the title (DES-006)", async ({ page }) => {
    await page.goto("/profile?edit=goal-date");
    const dialog = page.getByRole("dialog", { name: "Your goal date" });
    await expect(dialog).toBeVisible();
    // The text itself (the span's box includes the room reserved for the button).
    const title = await dialog.getByTestId("goal-date-dialog-title").evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
    const close = (await dialog.getByRole("button", { name: "Close" }).boundingBox())!;
    const overlaps =
      title.x < close.x + close.width &&
      close.x < title.x + title.width &&
      title.y < close.y + close.height &&
      close.y < title.y + title.height;
    expect(overlaps).toBe(false);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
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
      if (path === "/profile") {
        // FIX-020: the stats have loaded (the loaded state is the one that spilled).
        await expect(page.getByTestId("profile-stats")).toBeVisible();
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        expect(await textPastContentBox(page)).toEqual([]);
      }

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

  test("Learn: the top bar is static under 240 px and nothing hides under it", async ({ page }) => {
    await page.goto("/");
    const bar = page.getByRole("region", { name: "Your progress" });
    await expect(bar).toBeVisible();
    // Flush with the top at scroll 0, not pulled above it (main has no top padding here).
    // The path centres its next lesson on load, so scroll back up until that has settled.
    await expect
      .poll(async () => {
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        return Math.round((await bar.boundingBox())!.y);
      })
      .toBe(0);
    expect(await bar.evaluate((el) => getComputedStyle(el).position)).toBe("static");
    expect(await page.getByRole("main").evaluate((el) => getComputedStyle(el).paddingTop)).toBe(
      "0px",
    );
    // Scrolling moves the bar away with the page instead of covering the path.
    await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }));
    await expect.poll(async () => (await bar.boundingBox())!.y).toBeLessThan(-100);
  });

  test("Profile: no top padding under 240 px; the title starts at the top", async ({ page }) => {
    await page.goto("/profile");
    const h1 = page.getByRole("heading", { level: 1, name: "Profile" });
    await expect(h1).toBeVisible();
    expect(await page.getByRole("main").evaluate((el) => getComputedStyle(el).paddingTop)).toBe(
      "0px",
    );
    expect((await h1.boundingBox())!.y).toBeGreaterThanOrEqual(0);
  });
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

test.describe("DES-005 (2) screens at 188 px", () => {
  test.beforeEach(async ({ page }) => {
    await completeOnboarding(page);
  });

  for (const [name, path] of [
    ["Practice (new learner)", "/practice"],
    ["Topics", "/topics"],
    ["Leagues", "/leagues"],
  ] as const) {
    test(`${name} (${path}) has no horizontal overflow at 188 × 406`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});
