import { expect, type Locator, type Page } from "@playwright/test";

/**
 * DES-004-FU / PD-098: Learn's streak message, daily goal ring and goal plan live in the
 * top bar's Today popover. Opens it (never opens by itself) and returns the dialog.
 */
export async function openToday(page: Page): Promise<Locator> {
  const button = page.getByTestId("today-button");
  await expect(button).toBeVisible();
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  const dialog = page.getByRole("dialog", { name: "Today" });
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Closes the Today popover with Escape (focus returns to the Today button). */
export async function closeToday(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Today" })).toHaveCount(0);
}

/**
 * PLT-024 AC 9 as amended by PD-098: the course and level are the top bar's chips. The
 * level chip shows e.g. "A1 · 0 / 60"; `null` = no level chip (a course without levels).
 * `course` is the chip's name after "Course: ": the course title (GAM-017, PD-100), which
 * is the language name on general courses ("German", "Spanish").
 */
export async function expectCourseAndLevel(
  page: Page,
  language: string,
  level: string | null,
): Promise<void> {
  await expect(page.getByRole("img", { name: `Course: ${language}` })).toBeVisible();
  const chip = page.getByTestId("level-chip");
  if (level === null) await expect(chip).toHaveCount(0);
  else await expect(chip).toHaveText(new RegExp(`^${level} ·`));
}
