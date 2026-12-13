import { expect, test, type Page } from "@playwright/test";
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
});
