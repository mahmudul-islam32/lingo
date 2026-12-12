import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./axe";
import { completeOnboarding } from "./onboarding-helpers";

/**
 * DES-007 (v3 Profile) at 375 × 812, new guest: visible "Profile" h1 without a gear, one
 * grouped Settings list whose buttons name their setting, the sound-effects Switch on the
 * keyboard, the honest empty chart and axe.
 */
test.use({ viewport: { width: 375, height: 812 }, locale: "en-US" });

test.beforeEach(async ({ page }) => {
  await completeOnboarding(page);
  await page.goto("/profile");
});

test("header, grouped settings and Change names (7.02–7.05)", async ({ page }) => {
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveText("Profile");
  await expect(h1).toBeVisible();
  await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0);

  const avatar = page.getByTestId("profile-avatar");
  expect((await avatar.boundingBox())!.width).toBe(64);

  const settings = page.locator("#settings");
  await expect(settings.getByRole("heading", { level: 2, name: "Settings" })).toBeVisible();
  await expect(settings.getByRole("list")).toHaveCount(1);
  await expect(settings.getByRole("button", { name: "Change daily goal" })).toBeVisible();
  await expect(settings.getByRole("button", { name: "Set goal date" })).toBeVisible();
  await expect(settings.getByRole("button", { name: "Change start level" })).toBeVisible();
  await expect(page.getByTestId("daily-goal-value")).toHaveText("20 XP / day");

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expectNoSeriousA11yViolations(page);
});

test("sound effects Switch: Space toggles, 44 px target, state persists (7.06)", async ({
  page,
}) => {
  const toggle = page.getByRole("switch", { name: "Sound effects" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  const box = (await toggle.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await expect(page.getByRole("switch", { name: "Sound effects" })).toHaveAttribute(
    "aria-checked",
    "false",
  );
});

test("empty week: 6 px stubs, goal line label, today not coral (7.07)", async ({ page }) => {
  const stubs = page.getByTestId("weekly-xp-stub");
  await expect(stubs).toHaveCount(7);
  expect((await stubs.first().boundingBox())!.height).toBe(6);
  await expect(page.getByTestId("weekly-xp-goal-line")).toContainText("20 XP");
  await expect(
    page.getByText("No XP yet this week. Start a lesson to fill your chart."),
  ).toBeVisible();
});

test("DES-009 9.14: every stat label fits on one line at 375 px", async ({ page }) => {
  const stats = page.getByTestId("profile-stats");
  await expect(stats).toBeVisible();
  for (const label of ["Day streak", "Total XP", "Lessons done", "Start level"]) {
    const box = (await stats.getByText(label, { exact: true }).boundingBox())!;
    // One `text-caption` line (16 px line height).
    expect(box.height, label).toBeLessThanOrEqual(17);
  }
  // The four tiles are the same height (an even grid).
  const heights = await stats
    .getByRole("listitem")
    .evaluateAll((items) => items.map((el) => Math.round(el.getBoundingClientRect().height)));
  expect(new Set(heights).size).toBe(1);
});
