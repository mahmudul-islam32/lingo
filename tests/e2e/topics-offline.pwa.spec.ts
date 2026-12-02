import { expect, test } from "@playwright/test";
import { waitForServiceWorker } from "./helpers/service-worker";
import { completeOnboarding } from "./onboarding-helpers";

/**
 * GAM-016 AC 15 on a cold start: `/topics` is precached with the app shell (PLT-002), so a
 * full page load works with the network off and Practice stays the active tab.
 */
test("/topics opens offline after one online visit", async ({ page, context }) => {
  await completeOnboarding(page);
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await page.goto("/topics");
  await expect(page.getByRole("heading", { level: 1, name: "Life in Germany" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Practice" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await context.setOffline(false);
});
