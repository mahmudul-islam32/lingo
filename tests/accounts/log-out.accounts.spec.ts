import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "../e2e/axe";
import { GERMAN_LESSONS, nodeNamePattern } from "../e2e/helpers/course";
import { waitForServiceWorker } from "../e2e/helpers/service-worker";
import { completeOnboarding } from "../e2e/onboarding-helpers";
import { PASSWORD, uniqueEmail } from "./local-supabase";
import { createUserByMail } from "./helpers/mail";
import {
  deviceQueue,
  freshAccountDevice,
  learnTotalXp,
  logIn,
  playGermanLessons,
} from "./helpers/progress";
import { requireLocalStack } from "./helpers/stack";

/**
 * PLT-017 against the LOCAL Supabase stack (criterion 9): log out after a synced lesson,
 * log back in and the lesson is completed again; offline with an unsynced lesson the
 * warning names "1 result" and "Stay logged in" keeps everything.
 */
requireLocalStack();
test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

async function signedInWithOneLesson(page: Page) {
  const email = uniqueEmail("plt017");
  await createUserByMail(email, PASSWORD);
  await page.goto("/");
  await freshAccountDevice(page, email, PASSWORD);
  await completeOnboarding(page);
  return email;
}

async function openAccountRows(page: Page) {
  await page.goto("/profile");
  const group = page.getByTestId("account-rows");
  await expect(group).toBeVisible();
  return group;
}

test("log out → onboarding; log in again → the lesson is completed again", async ({ page }) => {
  const email = await signedInWithOneLesson(page);
  await playGermanLessons(page, [0]);
  await expect.poll(async () => (await deviceQueue(page)).length, { timeout: 15_000 }).toBe(0);
  const xp = await learnTotalXp(page);

  const group = await openAccountRows(page);
  await expect(group.getByTestId("account-email")).toContainText(email);
  // No Appearance row (criterion 8).
  await expect(page.getByRole("heading", { name: /appearance/i })).toHaveCount(0);
  await group.getByRole("button", { name: "Log out" }).click();
  const dialog = page.getByRole("dialog", { name: "Log out on this device?" });
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await expect(dialog).toContainText(
    "Your progress is saved to your account. This device will start fresh.",
  );
  const box = (await dialog.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(667);
  for (const b of await dialog.getByRole("button").all()) {
    expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  }
  await expectNoSeriousA11yViolations(page);
  await dialog.getByRole("button", { name: "Log out" }).click();

  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
  // Back never shows the previous account's data.
  await page.goBack();
  await expect(page.getByRole("img", { name: `Total XP: ${xp}` })).toHaveCount(0);

  await page.goto("/");
  await logIn(page, email, PASSWORD);
  await expect(page.getByRole("heading", { level: 1, name: "Learn" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(
    page.getByRole("button", { name: nodeNamePattern(GERMAN_LESSONS[0]!, "completed") }),
  ).toBeVisible();
  expect(await learnTotalXp(page)).toBe(xp);
});

test("offline with an unsynced lesson: the warning names 1 result; Stay logged in keeps it", async ({
  page,
  context,
}) => {
  await signedInWithOneLesson(page);
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await playGermanLessons(page, [0]);

  const group = await openAccountRows(page);
  await group.getByRole("button", { name: "Log out" }).click();
  const alert = page.getByRole("alertdialog", { name: "Log out on this device?" });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(
    "1 result hasn't been saved to your account yet. If you log out now, it'll be lost.",
  );
  await expect(alert.getByRole("button", { name: "Stay logged in" })).toBeFocused();
  await expect(alert.getByRole("button", { name: "Log out anyway" })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await alert.getByRole("button", { name: "Stay logged in" }).click();
  await expect(alert).toHaveCount(0);

  await expect(page.getByTestId("account-rows")).toBeVisible();
  expect((await deviceQueue(page)).filter((r) => r.kind === "lesson_result")).toHaveLength(1);
  await context.setOffline(false);
  await expect.poll(async () => (await deviceQueue(page)).length, { timeout: 15_000 }).toBe(0);
});
