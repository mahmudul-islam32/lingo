#!/usr/bin/env node
/**
 * CTO-028: measure what the service worker precaches on first visit.
 *
 * Run after `npm run build` (production, so `public/sw.js` exists):
 *   node scripts/measure-precache.mjs            # human-readable tables
 *   node scripts/measure-precache.mjs --json     # machine-readable (PLT-022 / PLT-033)
 *
 * Reads the precache manifest Serwist injects into `public/sw.js`, maps every URL to the
 * file the server sends (`.next/static`, prerendered `.next/server/app/*.html`, `public/`),
 * and sums raw and gzip sizes per category: shell, lesson pages (`/lesson/*`), lesson chunks
 * (a JS chunk that holds exactly one lesson's JSON), images and other. Lesson pages and
 * chunks are also split per course, using the course manifests in `content/courses`.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const ROOT = process.cwd();
const SW = join(ROOT, "public", "sw.js");
if (!existsSync(SW)) {
  console.error("public/sw.js not found: run `npm run build` first.");
  process.exit(1);
}

/** Precache URLs from the injected manifest (`{'revision':…,'url':'…'}` or JSON quotes). */
const sw = readFileSync(SW, "utf8");
const urls = [...new Set([...sw.matchAll(/["']url["']:\s*["']([^"']+)["']/g)].map((m) => m[1]))];

/** Lesson id → course id, from every course manifest. */
const lessonCourse = new Map();
const courseLessons = new Map();
const coursesDir = join(ROOT, "content", "courses");
for (const course of readdirSync(coursesDir)) {
  const manifest = join(coursesDir, course, "course.json");
  if (!existsSync(manifest)) continue;
  const data = JSON.parse(readFileSync(manifest, "utf8"));
  const id = data.id ?? course;
  const ids = data.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
  courseLessons.set(id, ids);
  for (const lessonId of ids) lessonCourse.set(lessonId, id);
}

/** The file the server sends for a precache URL, or null when it isn't on disk. */
function fileFor(url) {
  const path = decodeURIComponent(url.split("?")[0]);
  if (path.startsWith("/_next/")) return join(ROOT, ".next", path.slice("/_next/".length));
  const publicFile = join(ROOT, "public", path);
  if (path !== "/" && existsSync(publicFile) && statSync(publicFile).isFile()) return publicFile;
  const app = join(ROOT, ".next", "server", "app");
  const base = path === "/" ? "index" : path.slice(1);
  for (const candidate of [`${base}.html`, `${base}.body`, base]) {
    const file = join(app, candidate);
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

/** The single lesson a JS chunk holds, or null (the registry chunk lists every id). */
function lessonOfChunk(text) {
  let found = null;
  for (const id of lessonCourse.keys()) {
    if (!text.includes(`"${id}"`) && !text.includes(`'${id}'`) && !text.includes(`\\"${id}\\"`))
      continue;
    if (found) return null;
    found = id;
  }
  return found;
}

const CATEGORIES = ["shell", "lessonPages", "lessonChunks", "images", "other"];
const totals = Object.fromEntries(CATEGORIES.map((c) => [c, { count: 0, raw: 0, gzip: 0 }]));
const perCourse = new Map();
const missing = [];

function addCourse(course, kind, raw, gzip) {
  if (!perCourse.has(course)) {
    perCourse.set(course, {
      lessons: courseLessons.get(course)?.length ?? 0,
      pages: { count: 0, raw: 0, gzip: 0 },
      chunks: { count: 0, raw: 0, gzip: 0 },
    });
  }
  const entry = perCourse.get(course)[kind];
  entry.count += 1;
  entry.raw += raw;
  entry.gzip += gzip;
}

for (const url of urls) {
  const file = fileFor(url);
  if (!file) {
    missing.push(url);
    continue;
  }
  const buffer = readFileSync(file);
  const raw = buffer.length;
  const gzip = gzipSync(buffer, { level: 9 }).length;
  let category = "other";
  if (url.startsWith("/lesson/")) {
    category = "lessonPages";
    const course = lessonCourse.get(decodeURIComponent(url.slice("/lesson/".length)));
    if (course) addCourse(course, "pages", raw, gzip);
  } else if (url.startsWith("/images/")) {
    category = "images";
  } else if (url.startsWith("/_next/static/") && url.endsWith(".js")) {
    const lesson = lessonOfChunk(buffer.toString("utf8"));
    if (lesson) {
      category = "lessonChunks";
      addCourse(lessonCourse.get(lesson), "chunks", raw, gzip);
    } else category = "shell";
  } else if (
    url.startsWith("/_next/") ||
    url.startsWith("/icons/") ||
    !url.slice(1).includes(".") ||
    /\.(webmanifest|svg|png)$/.test(url)
  ) {
    category = "shell";
  }
  const t = totals[category];
  t.count += 1;
  t.raw += raw;
  t.gzip += gzip;
}

const all = CATEGORIES.reduce(
  (sum, c) => ({
    count: sum.count + totals[c].count,
    raw: sum.raw + totals[c].raw,
    gzip: sum.gzip + totals[c].gzip,
  }),
  { count: 0, raw: 0, gzip: 0 },
);

const result = {
  entries: urls.length,
  measured: all,
  categories: totals,
  courses: Object.fromEntries(perCourse),
  missing,
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(result, null, 2));
} else {
  const mb = (n) => (n / 1024 / 1024).toFixed(2);
  console.log(`Precache entries: ${urls.length} (not found on disk: ${missing.length})`);
  console.log("\n| Category | Entries | Raw MB | Gzip MB |\n|---|---:|---:|---:|");
  for (const c of CATEGORIES) {
    const t = totals[c];
    console.log(`| ${c} | ${t.count} | ${mb(t.raw)} | ${mb(t.gzip)} |`);
  }
  console.log(`| **total** | ${all.count} | ${mb(all.raw)} | ${mb(all.gzip)} |`);
  console.log(
    "\n| Course | Lessons | Pages | Pages gzip MB | Chunks | Chunks gzip MB |\n|---|---:|---:|---:|---:|---:|",
  );
  for (const [course, c] of perCourse) {
    console.log(
      `| ${course} | ${c.lessons} | ${c.pages.count} | ${mb(c.pages.gzip)} | ${c.chunks.count} | ${mb(c.chunks.gzip)} |`,
    );
  }
  if (missing.length) console.log(`\nNot found on disk: ${missing.slice(0, 10).join(", ")}`);
}
