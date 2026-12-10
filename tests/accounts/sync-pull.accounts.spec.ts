import { expect, test, type Browser } from "@playwright/test";
import { GERMAN_LESSONS, nodeNamePattern } from "../e2e/helpers/course";
import { completeOnboarding } from "../e2e/onboarding-helpers";
import { PASSWORD, signIn, uniqueEmail } from "./local-supabase";
import { createUserByMail } from "./helpers/mail";
import {
  deviceQueue,
  freshAccountDevice,
  germanResult,
  insertServerResults,
  learnTotalXp,
  logIn,
  patchSyncedSettings,
  playGermanLessons,
  progressView,
  seedDeviceResults,
} from "./helpers/progress";
import { requireLocalStack } from "./helpers/stack";

/**
 * PLT-015 against the LOCAL Supabase stack, two browser contexts = two devices:
 * criterion 5 (B logs in and shows what A has), criterion 6 (a lesson on B reaches A
 * without a reload) and PLT-013 criterion 11's screen check (criterion 9).
 */
requireLocalStack();
test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

async function device(browser: Browser) {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    viewport: { width: 375, height: 667 },
    hasTouch: true,
  });
  return context.newPage();
}

test("a second device carries on where the first left off", async ({ browser }) => {
  const email = uniqueEmail("plt015-devices");
  await createUserByMail(email, PASSWORD);

  const a = await device(browser);
  await a.goto("/");
  await freshAccountDevice(a, email, PASSWORD);
  await completeOnboarding(a);
  await playGermanLessons(a, [0, 1, 2]);
  await patchSyncedSettings(a, {
    startLevel: "A2",
    goalPlans: { "en-de": { targetLevel: "A2", targetDate: "2027-09-01" } },
  });
  await expect.poll(async () => (await deviceQueue(a)).length, { timeout: 15_000 }).toBe(0);
  const onA = await progressView(a);

  const b = await device(browser);
  await b.goto("/");
  await logIn(b, email, PASSWORD);
  await expect(b.getByRole("heading", { level: 1, name: "Learn" })).toBeVisible({
    timeout: 10_000,
  });
  expect(await progressView(b)).toEqual(onA);

  // Criterion 6: a lesson finished on B shows on A after A's next sync, no reload.
  const xpBefore = await learnTotalXp(a);
  const next = GERMAN_LESSONS.findIndex((l) => `/lesson/${l.id}` === onA.upNext);
  expect(next).toBeGreaterThanOrEqual(0);
  await playGermanLessons(b, [next]);
  await expect.poll(async () => (await deviceQueue(b)).length, { timeout: 15_000 }).toBe(0);
  const xpOnB = await learnTotalXp(b);
  await a.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(a.getByRole("img", { name: `Total XP: ${xpOnB}` })).toBeVisible({
    timeout: 10_000,
  });
  expect(xpOnB).toBeGreaterThan(xpBefore);
  await expect(
    a.getByRole("button", { name: nodeNamePattern(GERMAN_LESSONS[next]!, "completed") }),
  ).toBeVisible();
});

test("an existing account and a guest: Learn shows A, B and C done (PLT-013 AC 11)", async ({
  page,
}) => {
  const email = uniqueEmail("plt015-union");
  await createUserByMail(email, PASSWORD);
  const token = await signIn(email);
  const lessonA = germanResult(0, "2026-11-20T10:00:00Z");
  const lessonB = germanResult(1, "2026-11-20T10:10:00Z", { base: 10, bonus: 5 });
  await insertServerResults(token, [lessonA, lessonB]);

  await completeOnboarding(page);
  await seedDeviceResults(page, [
    germanResult(1, "2026-11-27T09:00:00Z"),
    germanResult(2, "2026-11-27T09:10:00Z", { base: 10, bonus: 5 }),
  ]);
  await logIn(page, email, PASSWORD);
  await expect(page.getByRole("status").filter({ hasText: "Your progress is saved." })).toBeVisible(
    {
      timeout: 20_000,
    },
  );
  await page.getByRole("link", { name: "Continue" }).click();
  expect(await learnTotalXp(page)).toBe(10 + 15 + 10 + 15);
  for (const i of [0, 1, 2]) {
    await expect(
      page.getByRole("button", { name: nodeNamePattern(GERMAN_LESSONS[i]!, "completed") }),
    ).toBeVisible();
  }
});
