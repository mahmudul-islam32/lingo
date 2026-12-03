import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { waitForServiceWorker } from "./helpers/service-worker";
import { completeOnboarding } from "./onboarding-helpers";

/**
 * GAM-016 AC 15 on a cold start: `/topics` is precached with the app shell (PLT-002), so a
 * full page load works with the network off and Practice stays the active tab. FIX-019: the
 * topics themselves load offline too (a real topic row, not the empty or error state).
 */
const DOCTOR = (
  JSON.parse(
    readFileSync(path.join(process.cwd(), "content", "courses", "en-de", "topics.json"), "utf8"),
  ) as { topics: { title: string; lessonIds: string[] }[] }
).topics.find((topic) => topic.title === "At the doctor's");

test("/topics opens offline after one online visit", async ({ page, context }) => {
  await completeOnboarding(page);
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await page.goto("/topics");
  await expect(page.getByRole("heading", { level: 1, name: "Life in Germany" })).toBeVisible();
  expect(DOCTOR, 'content/courses/en-de/topics.json has no topic "At the doctor\'s"').toBeDefined();
  const doctor = page.getByRole("button", { name: /^At the doctor's/ });
  await expect(doctor).toBeVisible();
  await expect(doctor).toContainText(new RegExp(`\\d+ of ${DOCTOR!.lessonIds.length} done$`));
  await expect(page.getByText("We couldn't load the topics.")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Practice" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await context.setOffline(false);
});
