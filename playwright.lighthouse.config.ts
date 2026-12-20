import { defineConfig } from "@playwright/test";

/**
 * CTO-029: Lighthouse on 5 routes of the production build (`next start`), mobile preset,
 * 3 runs per URL, median reported. Results go to `lighthouse-results/` (JSON + Markdown)
 * and, in CI, to the job summary. Warn-only: scores below the PRD bars never fail the run;
 * only the first-load JS budget can (see the spec). Run with `npm run lighthouse` after
 * `npm run build`. Set `LH_BASE_URL` to measure an app that is already running.
 */
const PORT = Number(process.env.LH_PORT ?? 3200);
const baseURL = process.env.LH_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/lighthouse",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  // 5 routes × 3 runs, each run ~15–30 s with simulated slow 4G.
  timeout: 15 * 60_000,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  projects: [{ name: "lighthouse" }],
  webServer: process.env.LH_BASE_URL
    ? undefined
    : {
        command: `npx next start --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
