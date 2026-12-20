import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, test, type BrowserContext } from "@playwright/test";
import { GERMAN_LESSON_1 } from "../e2e/helpers/course";
import { completeOnboarding } from "../e2e/onboarding-helpers";

/**
 * CTO-029: Lighthouse (mobile preset: Moto G class, simulated slow 4G, ARCHITECTURE §13) on
 * the production build. Each route runs 3 times; the run with the median Performance score
 * is reported. Lighthouse 12 has no PWA category, so "installable" comes from Chromium's
 * own `Page.getInstallabilityErrors` on the same page.
 *
 * Lighthouse drives a tab in a persistent Chromium context over the debugging port, so the
 * guest seeded by `completeOnboarding` (the e2e helper) is the storage Lighthouse sees.
 * `/onboarding` runs in a fresh profile.
 *
 * Warn-only (AC 4): scores below the PRD bars are reported, never failed. The first-load
 * JS budget (≤ 170 KB gzip per route) fails only when `LH_JS_BUDGET_ENFORCED=1`.
 */

const RUNS = Number(process.env.LH_RUNS ?? 3);
const DEBUG_PORT = Number(process.env.LH_DEBUG_PORT ?? 9333);
const OUT_DIR = join(process.cwd(), "lighthouse-results");
const JS_BUDGET_KB = 170;
const BARS = { performance: 90, accessibility: 95 } as const;

interface RouteResult {
  route: string;
  performance: number;
  accessibility: number;
  bestPractices: number;
  installable: boolean;
  installabilityErrors: string[];
  lcpMs: number;
  cls: number;
  tbtMs: number;
  scriptKb: number;
  runs: number[];
}

const ROUTES: { route: string; seeded: boolean }[] = [
  { route: "/onboarding", seeded: false },
  { route: "/", seeded: true },
  { route: `/lesson/${encodeURIComponent(GERMAN_LESSON_1.id)}`, seeded: true },
  { route: "/practice", seeded: true },
  { route: "/profile", seeded: true },
];

const results: RouteResult[] = [];

async function launch(): Promise<{ context: BrowserContext; dir: string }> {
  const dir = mkdtempSync(join(tmpdir(), "polyglow-lh-"));
  const context = await chromium.launchPersistentContext(dir, {
    headless: true,
    executablePath: process.env.LH_CHROME_PATH || undefined,
    args: [`--remote-debugging-port=${DEBUG_PORT}`],
  });
  return { context, dir };
}

/** Chromium's installability check for the page at `url` (no errors = installable). */
async function installability(context: BrowserContext, url: string): Promise<string[]> {
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  const cdp = await context.newCDPSession(page);
  const { installabilityErrors } = (await cdp.send("Page.getInstallabilityErrors")) as {
    installabilityErrors: { errorId: string }[];
  };
  await page.close();
  return installabilityErrors.map((error) => error.errorId);
}

/** Empties Chromium's HTTP cache (Lighthouse skips this when storage reset is off). */
async function clearHttpCache(context: BrowserContext): Promise<void> {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.clearBrowserCache");
  await page.close();
}

type Lhr = {
  categories: Record<string, { score: number | null }>;
  audits: Record<
    string,
    {
      numericValue?: number;
      details?: { items?: { resourceType?: string; transferSize?: number }[] };
    }
  >;
};

async function runLighthouse(url: string, resetStorage: boolean): Promise<Lhr> {
  const { default: lighthouse } = await import("lighthouse");
  const result = await lighthouse(url, {
    port: DEBUG_PORT,
    output: "json",
    logLevel: "error",
    onlyCategories: ["performance", "accessibility", "best-practices"],
    disableStorageReset: !resetStorage,
  });
  if (!result) throw new Error(`Lighthouse returned no result for ${url}`);
  return result.lhr as unknown as Lhr;
}

const score = (lhr: Lhr, id: string) => Math.round((lhr.categories[id]?.score ?? 0) * 100);

function toResult(route: string, lhr: Lhr, runs: number[], errors: string[]): RouteResult {
  const scripts =
    lhr.audits["resource-summary"]?.details?.items?.find((item) => item.resourceType === "script")
      ?.transferSize ?? 0;
  return {
    route,
    performance: score(lhr, "performance"),
    accessibility: score(lhr, "accessibility"),
    bestPractices: score(lhr, "best-practices"),
    installable: errors.length === 0,
    installabilityErrors: errors,
    lcpMs: Math.round(lhr.audits["largest-contentful-paint"]?.numericValue ?? 0),
    cls: Number((lhr.audits["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(3)),
    tbtMs: Math.round(lhr.audits["total-blocking-time"]?.numericValue ?? 0),
    scriptKb: Math.round(scripts / 1024),
    runs,
  };
}

test.describe.serial("Lighthouse (CTO-029)", () => {
  for (const { route, seeded } of ROUTES) {
    test(`${route}`, async ({ baseURL }) => {
      const url = new URL(route, baseURL).toString();
      const { context, dir } = await launch();
      try {
        if (seeded) {
          const page = await context.newPage();
          await completeOnboarding(page);
          // Keep the guest (IndexedDB) but drop the service worker and its caches, so
          // Lighthouse measures a network load (first-load JS), not a cache hit.
          await page.evaluate(async () => {
            const registrations = await navigator.serviceWorker.getRegistrations();
            await Promise.all(registrations.map((registration) => registration.unregister()));
            const keys = await caches.keys();
            await Promise.all(keys.map((key) => caches.delete(key)));
          });
          await page.close();
        }
        const errors = await installability(context, url);
        const lhrs: Lhr[] = [];
        for (let i = 0; i < RUNS; i += 1) {
          if (seeded) await clearHttpCache(context);
          lhrs.push(await runLighthouse(url, !seeded));
        }
        const sorted = [...lhrs].sort((a, b) => score(a, "performance") - score(b, "performance"));
        const median = sorted[Math.floor(sorted.length / 2)]!;
        const result = toResult(
          route,
          median,
          lhrs.map((lhr) => score(lhr, "performance")),
          errors,
        );
        results.push(result);
        mkdirSync(OUT_DIR, { recursive: true });
        const slug =
          route === "/" ? "learn" : route.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
        writeFileSync(join(OUT_DIR, `${slug}.json`), JSON.stringify(median, null, 2));

        // Warn-only quality bars (AC 4): annotate, never fail.
        for (const [key, bar] of Object.entries(BARS)) {
          const value = result[key as keyof typeof BARS];
          if (value < bar) {
            test.info().annotations.push({
              type: "warning",
              description: `${route}: ${key} ${value} < ${bar}`,
            });
          }
        }
        if (process.env.LH_JS_BUDGET_ENFORCED === "1") {
          expect(result.scriptKb, `${route}: script transfer (gzip) in KB`).toBeLessThanOrEqual(
            JS_BUDGET_KB,
          );
        }
      } finally {
        await context.close();
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }

  test.afterAll(() => {
    if (results.length === 0) return;
    const rows = results.map(
      (r) =>
        `| \`${r.route}\` | ${r.performance} | ${r.accessibility} | ${r.bestPractices} | ${r.installable ? "yes" : `no (${r.installabilityErrors.join(", ")})`} | ${(r.lcpMs / 1000).toFixed(2)} s | ${r.cls} | ${r.tbtMs} ms | ${r.scriptKb} KB | ${r.runs.join(" / ")} |`,
    );
    const markdown = [
      "## Lighthouse (CTO-029, mobile, median of " + RUNS + " runs)",
      "",
      `PRD bars: Performance ≥ ${BARS.performance}, Accessibility ≥ ${BARS.accessibility}, installable. JS budget ≤ ${JS_BUDGET_KB} KB gzip per route (script transfer). Warn-only.`,
      "",
      "| Route | Perf | A11y | Best pr. | Installable | LCP | CLS | TBT | JS (gzip) | Perf runs |",
      "|---|---:|---:|---:|---|---:|---:|---:|---:|---|",
      ...rows,
      "",
    ].join("\n");
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(join(OUT_DIR, "summary.md"), markdown);
    writeFileSync(join(OUT_DIR, "summary.json"), JSON.stringify(results, null, 2));
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
    console.log(markdown);
  });
});
