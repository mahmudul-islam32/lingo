import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./axe";
import { GERMAN_LESSON_1, lessonUrl } from "./helpers/course";
import { completeOnboarding } from "./onboarding-helpers";

/** PLT-024 AC 3: the language name comes from the default course (en-de). */
const WELCOME = "Learn German in five minutes a day.";
const COURSE = "What do you want to learn?";
const LEVEL = "Where do you want to start?";
const GOAL = "Choose a daily goal";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** DES-006 6.O6: the step header's progress bar ("Setup progress", "Step n of total"). */
async function expectStep(page: Page, step: number, total: number) {
  const bar = page.getByRole("progressbar", { name: "Setup progress" });
  await expect(bar).toHaveAttribute("aria-valuenow", String(step));
  await expect(bar).toHaveAttribute("aria-valuetext", `Step ${step} of ${total}`);
  await expect(page.getByText(`Step ${step} of ${total}`)).toHaveCount(0);
}

/** Waits for the step's fade-in (finite animations) to finish, so axe measures final colours. */
async function axeAfterAnimations(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        // Skip looping ones (e.g. skeleton pulses).
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  );
  await expectNoSeriousA11yViolations(page);
}

test.describe("onboarding (PLT-004)", () => {
  // Criterion 15: keyboard only, as a new visitor; lands in Lesson 1, then Learn stays home.
  test("a new visitor completes onboarding with the keyboard only", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not Tab to all controls by default");
    await page.goto("/");
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(h1(page)).toHaveText(WELCOME);

    await page.keyboard.press("Tab"); // skip link
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Get started" })).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(h1(page)).toHaveText(COURSE);
    await expect(h1(page)).toBeFocused();
    await expectStep(page, 2, 4);
    const german = page.getByRole("radio", { name: "German" });
    await expect(german).toBeVisible(); // course data loaded
    // PLT-024 AC 1, 2 / TELC-001: German, telc B1 and Einbürgerungstest are offered;
    // German is preselected; Spanish isn't offered.
    await expect(page.getByRole("radio")).toHaveCount(3);
    await expect(german).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText("Spanish")).toHaveCount(0);
    // Back comes before the heading; Shift+Tab reaches it, Tab goes on to the option.
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("button", { name: "Back" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(german).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
    await page.keyboard.press("Enter");

    // PLT-025: start level, A1 preselected; keep it.
    await expect(h1(page)).toHaveText(LEVEL);
    await expect(h1(page)).toBeFocused();
    await expectStep(page, 3, 4);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("radio", { name: "A1 · Beginner" })).toBeFocused();
    await expect(page.getByRole("radio", { name: "A1 · Beginner" })).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(h1(page)).toHaveText(GOAL);
    await expect(h1(page)).toBeFocused();
    await expectStep(page, 4, 4);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("radio", { name: "Casual 10 XP" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    const regular = page.getByRole("radio", { name: "Regular 20 XP" });
    await expect(regular).toBeFocused();
    await expect(regular).toHaveAttribute("aria-checked", "true");
    // DES-006 6.O13: the minutes caption follows the choice.
    await expect(page.getByTestId("goal-minutes")).toHaveText("About 10 minutes a day");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Start learning" })).toBeFocused();
    await page.keyboard.press("Enter");

    // PLT-007 criterion 6 / PLT-024 AC 4: "Start learning" opens the first German lesson;
    // Learn is home from then on.
    await expect(page).toHaveURL(lessonUrl(GERMAN_LESSON_1.id));
    await page.goto("/");
    await expect(h1(page)).toHaveText("Learn");
    await page.reload();
    await expect(h1(page)).toHaveText("Learn");
    await expect(page).toHaveURL(/\/$/);
  });

  test("criterion 9: /profile redirects to onboarding until it is complete, then the reverse", async ({
    page,
  }) => {
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/onboarding$/);
    await completeOnboarding(page);
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/profile");
    await expect(h1(page)).toHaveText("Profile");
  });

  test("criteria 6 and 10: Back keeps selections; a reload restarts at Welcome", async ({
    page,
  }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("radio", { name: "German" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("radio", { name: "A2 · Elementary" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("radio", { name: "Serious 30 XP" }).click();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("radio", { name: "A2 · Elementary" })).toBeChecked();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("radio", { name: "German" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await page.reload();
    await expect(h1(page)).toHaveText(WELCOME);
    await page.goto("/");
    await expect(page).toHaveURL(/\/onboarding$/);
  });

  test("criterion 14: no serious or critical axe violations on any step", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(h1(page)).toHaveText(WELCOME);
    await axeAfterAnimations(page);
    await page.getByRole("button", { name: "Get started" }).click();
    await expect(page.getByRole("radio", { name: "German" })).toBeVisible();
    await axeAfterAnimations(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(h1(page)).toHaveText(LEVEL);
    await axeAfterAnimations(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(h1(page)).toHaveText(GOAL);
    await axeAfterAnimations(page);
    await page.getByRole("radio", { name: "Intense 50 XP" }).click();
    await axeAfterAnimations(page);
  });

  test("DES-006 6.O8: each course's purpose line stays inside its card at 375 px", async ({
    page,
  }) => {
    // Font-independent (CTO review): the line may wrap with a wider fallback font, but it is
    // never cut, never runs under the badge or the marker, and the card stays 72–96 px tall
    // (one line of title + at most two of purpose).
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Get started" }).click();
    const radios = page.getByRole("radio");
    await expect(radios).toHaveCount(3);
    for (const [index, purpose] of [
      "German for everyday life",
      "Build up to the B1 exam",
      "All 310 official test questions",
    ].entries()) {
      const radio = radios.nth(index);
      await expect(radio).toHaveAccessibleDescription(purpose);
      const line = radio.getByText(purpose, { exact: true });
      const fit = await line.evaluate((el) => {
        // The text span is inline; its block line box (OptionCard's description) can scroll.
        const block = el.parentElement!;
        const style = getComputedStyle(block);
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        const card = el.closest('[role="radio"]')!;
        const badge = card.querySelector('[data-testid="course-badge"]')!.getBoundingClientRect();
        const marker = card.querySelector('span[aria-hidden="true"].rounded-full')!;
        return {
          overflowing: block.scrollWidth > block.clientWidth,
          ellipsis: style.textOverflow === "ellipsis",
          afterBadge: text.left >= badge.right,
          beforeMarker: text.right <= marker.getBoundingClientRect().left,
        };
      });
      expect(fit, purpose).toEqual({
        overflowing: false,
        ellipsis: false,
        afterBadge: true,
        beforeMarker: true,
      });
      const height = (await radio.boundingBox())!.height;
      expect(height, purpose).toBeGreaterThanOrEqual(72);
      expect(height, purpose).toBeLessThanOrEqual(96);
    }
  });

  test("DES-006 6.O2: the welcome hero stops floating, and never floats with reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/onboarding");
    const lumi = page.getByTestId("welcome-hero").locator('svg[data-pose="celebrating"]');
    await expect(lumi).toBeVisible();
    expect(await lumi.evaluate((el) => el.getAnimations().length)).toBe(0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.reload();
    await expect(lumi).toBeVisible();
    const timing = await lumi.evaluate((el) => {
      const [animation] = el.getAnimations();
      const t = animation?.effect?.getTiming();
      return t ? { iterations: t.iterations, duration: t.duration } : null;
    });
    expect(timing).toEqual({ iterations: 2, duration: 2000 });
  });
});

test.describe("onboarding at 375 × 667 (criterion 13)", () => {
  test.use({ viewport: { width: 375, height: 667 } });

  async function expectStepFits(page: Page, primary: string) {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    for (const radio of await page.getByRole("radio").all()) {
      await expect(radio).toBeInViewport({ ratio: 1 });
      const box = await radio.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(48);
    }
    const button = page.getByRole("button", { name: primary });
    await expect(button).toBeInViewport({ ratio: 1 });
    const box = await button.boundingBox();
    // Pinned to the bottom: the button ends within the footer padding of the viewport edge.
    expect(667 - (box!.y + box!.height)).toBeLessThanOrEqual(48);
  }

  test("every option is visible, at least 48 px tall, primary button at the bottom", async ({
    page,
  }) => {
    await page.goto("/onboarding");
    await expect(h1(page)).toHaveText(WELCOME);
    await expectStepFits(page, "Get started");
    await page.getByRole("button", { name: "Get started" }).click();
    // PLT-024 AC 13: the German card fits in full.
    await expect(page.getByRole("radio", { name: "German" })).toBeVisible();
    await expectStepFits(page, "Continue");
    await page.getByRole("button", { name: "Continue" }).click();
    // PLT-025 AC 16: the start level step fits too.
    await expect(h1(page)).toHaveText(LEVEL);
    await expect(page.getByRole("radio")).toHaveCount(2);
    await expectStepFits(page, "Continue");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(h1(page)).toHaveText(GOAL);
    await expect(page.getByRole("radio")).toHaveCount(4);
    await expectStepFits(page, "Start learning");
    // DES-006 6.O13: the minutes caption sits above the button, visible without scrolling.
    await page.getByRole("radio", { name: "Regular 20 XP" }).click();
    const caption = page.getByTestId("goal-minutes");
    await expect(caption).toHaveText("About 10 minutes a day");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(caption).toBeInViewport({ ratio: 1 });
    const button = (await page.getByRole("button", { name: "Start learning" }).boundingBox())!;
    const line = (await caption.boundingBox())!;
    expect(line.y + line.height).toBeLessThanOrEqual(button.y);
  });
});
