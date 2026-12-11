import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "../e2e/axe";
import { completeOnboarding } from "../e2e/onboarding-helpers";
import { requireLocalStack } from "./helpers/stack";

/**
 * DES-006 (auth screens, CON-006 §5): header with the page's only h1 and "Close" (back to
 * the previous in-app page, else Learn), the eye button inside the password field (one
 * name, `aria-pressed`), "Forgot password?" right-aligned under the field, the button 24 px
 * below it, at 375 × 812 with axe. Nothing here talks to Supabase, so with
 * `ACCOUNTS_BASE_URL` (an accounts-on build) it runs without the local stack.
 */
if (!process.env.ACCOUNTS_BASE_URL) requireLocalStack();
test.use({ viewport: { width: 375, height: 812 } });

test("log in: header, eye button, forgot link, spacing, axe; Close goes back", async ({ page }) => {
  await completeOnboarding(page);
  await page.goto("/profile");
  await page.getByRole("link", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/log-in$/);

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveText("Welcome back");
  const close = page.getByRole("button", { name: "Close" });
  const closeBox = (await close.boundingBox())!;
  expect(closeBox.width).toBe(44);
  expect(closeBox.height).toBe(44);
  // Title left, Close right on the same row.
  const h1Box = (await h1.boundingBox())!;
  expect(h1Box.x).toBeLessThanOrEqual(17);
  expect(closeBox.x).toBeGreaterThan(h1Box.x);

  const password = page.getByLabel("Password", { exact: true });
  const eye = page.getByRole("button", { name: "Show password" });
  const field = (await password.boundingBox())!;
  const eyeBox = (await eye.boundingBox())!;
  // The eye sits inside the field, vertically centred, 44 × 44.
  expect(eyeBox.width).toBe(44);
  expect(eyeBox.x + eyeBox.width).toBeLessThanOrEqual(field.x + field.width);
  expect(eyeBox.x).toBeGreaterThan(field.x + field.width / 2);
  expect(Math.abs(eyeBox.y + 22 - (field.y + field.height / 2))).toBeLessThanOrEqual(1);
  await password.fill("secret-123");
  await expect(eye).toHaveAttribute("aria-pressed", "false");
  await eye.click();
  await expect(eye).toHaveAttribute("aria-pressed", "true");
  await expect(password).toHaveAttribute("type", "text");
  await expect(page.getByRole("button", { name: "Show password" })).toHaveCount(1);

  // "Forgot password?" right-aligned directly under the field; button 24 px below it.
  const forgot = (await page.getByRole("link", { name: "Forgot password?" }).boundingBox())!;
  expect(Math.abs(forgot.x + forgot.width - (field.x + field.width))).toBeLessThanOrEqual(5);
  expect(forgot.y - (field.y + field.height)).toBeLessThanOrEqual(8);
  const submit = (await page.getByRole("button", { name: "Log in" }).boundingBox())!;
  expect(Math.round(submit.y - (forgot.y + forgot.height))).toBe(24);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expectNoSeriousA11yViolations(page);

  await close.click();
  await expect(page).toHaveURL(/\/profile$/);
});

test("Close on a page opened directly (no previous in-app page) goes to Learn", async ({
  page,
}) => {
  await completeOnboarding(page);
  await page.goto("/reset-password");
  await expect(page.getByRole("heading", { level: 1, name: "Reset your password" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Learn" })).toBeVisible();
});

test("sign up: one h1, Close, eye button, errors linked, axe", async ({ page }) => {
  await completeOnboarding(page);
  await page.goto("/sign-up");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Create your account");
  await expect(page.getByRole("button", { name: "Close" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show password" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expectNoSeriousA11yViolations(page);
});
