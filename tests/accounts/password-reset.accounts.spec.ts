import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "../e2e/axe";
import { completeOnboarding } from "../e2e/onboarding-helpers";
import { PASSWORD, authFetch, uniqueEmail } from "./local-supabase";
import { createUserByMail, waitForAuthLink } from "./helpers/mail";
import { logIn } from "./helpers/progress";
import { AUTH_STORAGE_KEY, requireLocalStack } from "./helpers/stack";

/**
 * PLT-012 criterion 7 against the LOCAL Supabase stack: request a reset, read the mail
 * from the local mail UI, open the link, set a new password, log out, log in with the new
 * password; the old one no longer works. Plus criterion 8 (axe, 375 px).
 */
requireLocalStack();
test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

const NEW_PASSWORD = "brand-new-lantern-7";

async function passwordWorks(email: string, password: string) {
  const res = await authFetch("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return res.ok;
}

test("reset by mail, set a new password, log out, log in with it", async ({ page }) => {
  const email = uniqueEmail("plt012-reset");
  await createUserByMail(email, PASSWORD);

  await page.goto("/log-in");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/reset-password$/);
  await expectNoSeriousA11yViolations(page);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(
    page.getByText(`If there's an account for ${email}, we've sent a link to reset your password.`),
  ).toBeVisible();
  await expectNoSeriousA11yViolations(page);

  await page.goto(await waitForAuthLink(email, "recovery"));
  await expect(page).toHaveURL(/\/reset-password\/new$/, { timeout: 15_000 });
  await expect(page.getByLabel("New password")).toHaveAttribute("autocomplete", "new-password");
  await expect(page.getByLabel("Confirm password")).toHaveAttribute("autocomplete", "new-password");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByLabel("New password").fill(NEW_PASSWORD);
  await page.getByLabel("Confirm password").fill("not-the-same-1");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("The passwords don't match.")).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.getByLabel("Confirm password").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Save new password" }).click();

  // Signed in, on to Learn (this account never onboarded, so onboarding opens).
  await expect(page).toHaveURL(/\/(onboarding)?$/, { timeout: 15_000 });
  expect(await passwordWorks(email, PASSWORD)).toBe(false);
  expect(await passwordWorks(email, NEW_PASSWORD)).toBe(true);

  await completeOnboarding(page);
  await page.goto("/profile");
  await page.getByTestId("account-rows").getByRole("button", { name: "Log out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  expect(
    await page.evaluate((key) => window.localStorage.getItem(key), AUTH_STORAGE_KEY),
  ).toBeNull();

  await logIn(page, email, NEW_PASSWORD);
  await expect(page.getByRole("heading", { level: 1, name: "Learn" })).toBeVisible({
    timeout: 15_000,
  });
});

test("a used recovery link shows the expired copy with Request a new link", async ({ page }) => {
  await page.goto("/auth/callback?type=recovery&error=access_denied&error_code=otp_expired");
  await expect(page.getByRole("alert").filter({ hasText: "This link has expired." })).toBeVisible();
  await page.getByRole("link", { name: "Request a new link" }).click();
  await expect(page).toHaveURL(/\/reset-password$/);
});
