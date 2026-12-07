import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "../e2e/axe";
import { waitForServiceWorker } from "../e2e/helpers/service-worker";
import { completeOnboarding } from "../e2e/onboarding-helpers";
import { PASSWORD, uniqueEmail } from "./local-supabase";
import { createUserByMail } from "./helpers/mail";
import { freshAccountDevice, playGermanLessons } from "./helpers/progress";
import { requireLocalStack } from "./helpers/stack";

/**
 * PLT-016 criterion 7 against the LOCAL Supabase stack: signed in, Profile shows the email
 * and "All progress saved"; offline after a lesson the pending count; back online "All
 * progress saved" within 10 s. Plus criterion 8 at 375 × 667 and the guest card.
 */
requireLocalStack();
test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

test("guest card, then signed-in sync line offline and back online", async ({ page, context }) => {
  await completeOnboarding(page);
  await page.goto("/profile");
  const guestCard = page.getByTestId("account-card");
  // DES-007: one "Save your progress" link row to sign-up, Log in as a separate link.
  await expect(
    guestCard.getByRole("link", { name: "Save your progress Create an account" }),
  ).toHaveAttribute("href", "/sign-up");
  await expect(guestCard.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/log-in");
  await expectNoSeriousA11yViolations(page);

  // A fresh context for the account device.
  const email = uniqueEmail("plt016");
  await createUserByMail(email, PASSWORD);
  const device = await context.browser()!.newContext({
    baseURL: test.info().project.use.baseURL,
    viewport: { width: 375, height: 667 },
    hasTouch: true,
  });
  const a = await device.newPage();
  await a.goto("/");
  await freshAccountDevice(a, email, PASSWORD);
  await completeOnboarding(a);
  await waitForServiceWorker(a);

  await a.goto("/profile");
  const card = a.getByTestId("account-card");
  await expect(card.getByTestId("signed-in-as")).toContainText(email);
  const line = card.getByTestId("sync-line");
  await expect(line).toHaveText("All progress saved", { timeout: 15_000 });
  expect(await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await expectNoSeriousA11yViolations(a);

  await device.setOffline(true);
  await playGermanLessons(a, [0]);
  await a.goto("/profile");
  await expect(line).toHaveText("You're offline. 1 result will sync when you're back online.");
  await expectNoSeriousA11yViolations(a);

  await device.setOffline(false);
  await expect(line).toHaveText("All progress saved", { timeout: 10_000 });
  await device.close();
});
