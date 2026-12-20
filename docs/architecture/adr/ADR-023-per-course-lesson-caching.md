# ADR-023: Per-course lesson caching (shell-only precache, runtime course caches)

- **Status:** accepted
- **Date:** 2026-12-20
- **Ticket:** CTO-028 (gates PLT-033)
- **Decisions:** PD-105 (offline guarantee per course), CTO-014 (offline budget)
- **Amends:** ARCHITECTURE.md §10 (PWA and service worker), §13 (performance budget)

## Context

`PRECACHED_ROUTES` (`src/app/_pwa/pwa-config.ts`) adds every prerendered `/lesson/<id>` page
of every bundled course to the build-time precache, and Serwist adds every JS chunk, including
one chunk per lesson (each lesson JSON is its own dynamic `import()`, ARCHITECTURE §9). So the
first visit downloads every course, whatever the learner picked.

### Measurement (production build of `main` at `3e6892c`, 2026-12-20)

`node scripts/measure-precache.mjs` (added with this ADR) reads the manifest injected into
`public/sw.js` and sizes each entry as the server sends it (gzip level 9):

| Category                                   |  Entries |    Raw MB |  Gzip MB |
| ------------------------------------------ | -------: | --------: | -------: |
| Shell (routes, JS/CSS, icons, manifest)    |       70 |      1.98 |     0.63 |
| Lesson pages (`/lesson/*` HTML)            |      769 |     14.84 |     3.42 |
| Lesson JSON chunks                         |      769 |      4.97 |     1.32 |
| Images (`/images/eb/*`, Einbürgerungstest) |       16 |      0.76 |     0.71 |
| **Total**                                  | **1624** | **22.56** | **6.08** |

| Course                | Lessons | Pages gzip MB | Chunks gzip MB |               Total gzip MB |
| --------------------- | ------: | ------------: | -------------: | --------------------------: |
| `telc-b1-en-de`       |     578 |          2.57 |           0.93 |                        3.50 |
| `en-de`               |     130 |          0.58 |           0.15 |                        0.73 |
| `einbuergerung-en-de` |      56 |          0.25 |           0.24 | 0.49 (+ 0.71 images = 1.20) |
| `en-es` (hidden)      |       5 |          0.02 |           0.00 |                        0.02 |

A new learner on `en-de` downloads 6.08 MB gzip in 1624 requests, but needs only 0.63 MB
(shell) + 0.73 MB (`en-de`) = **1.36 MB**. Other courses are 78 % of the first-visit bytes.
The §13 budget ("shell + Unit 1 content ≤ 3 MB") is exceeded twice over.

## Decision

### 1. Build-time precache = shell only

The precache keeps:

- the shell routes (`/`, `/practice`, `/topics`, `/leagues`, `/profile`, `/onboarding`) and
  `/offline`;
- the account routes, in an accounts build only (ADR-020 §1);
- icons, `manifest.webmanifest` and `/icon.svg`;
- the app's own JS/CSS chunks.

It holds **no** `/lesson/*` page, **no** lesson JSON chunk and **no** course image of any
course:

- `LESSON_ROUTES` is removed from `PRECACHED_ROUTES`.
- Lesson chunks get a per-course name. The generated loaders (`bundled-content.ts`,
  `generated-exam-loaders.ts`) add `/* webpackChunkName: "lessons/<courseId>/<lessonId>" */` to
  each lesson `import()`, so every lesson chunk lives under
  `/_next/static/chunks/lessons/<courseId>/`. The Serwist `manifestTransforms` in
  `next.config.ts` drops entries under `/_next/static/chunks/lessons/` and `/images/`.
- A unit test on `PRECACHED_ROUTES` and the transform asserts that there is no `/lesson/`,
  `/chunks/lessons/` or `/images/` URL (PLT-033 AC 1). The `pwa-prod` e2e checks the built
  manifest (PLT-033 AC 8b).

### 2. One runtime cache per course and content version

- **Cache name:** `lessons-<courseId>-v<course.version>`, like CTO-014's `audio-v<version>`.
  It holds the course's lesson pages (`/lesson/<id>` HTML), its lesson chunks, and the
  course's images (`/images/eb/**` belongs to `einbuergerung-en-de`).
- **Course cache manifest.** The build emits one JSON file per course,
  `/_next/static/course-cache/<courseId>-v<version>.json`, listing those URLs. A small webpack
  plugin in `next.config.ts` (cto-owned) writes it from the compilation's chunk names (§1)
  and the course manifests. Only the build knows the hashed chunk URLs, so the client never
  derives them.
- **Serving.** A runtime rule in `src/app/sw.ts`, placed before `defaultCache`, matches
  `/lesson/*` documents, `/_next/static/chunks/lessons/**` and `/images/**`. It answers from
  `caches.match()` across the `lessons-*` caches first, then the network. On a network
  failure the document fallback stays `/offline`. Hashed chunk URLs never go stale; a page is
  replaced by the next warm-up of a new version (§4).

### 3. When a course is warmed

The page asks the service worker with a message, and the service worker does the work, so a
warm-up survives navigation:
`navigator.serviceWorker.controller.postMessage({ type: "polyglow:warm-course", courseId })`.

- **Triggers:**
  - after onboarding saves the course. The first lesson is **not** delayed: lesson 1 loads
    from the network as today, and the warm-up starts on `requestIdleCallback` or after 3 s,
    whichever comes first;
  - after Profile → Course switches course, online;
  - on app start, when the active course's cache at its current version is missing or
    incomplete.
- **Work:** the service worker fetches the course cache manifest, skips URLs already
  cached, and fetches the rest with **at most 4 requests in flight**. It stores a response
  only if `ok`, and replies with
  `{ type: "polyglow:course-cache", courseId, status: "warming" | "ready" | "failed", done, total }`.
- **Signal:** dev-platform exposes the status in `src/lib/offline/` (a `useCourseCache()`
  hook) and mirrors it on `document.documentElement.dataset.courseCache` (`warming` /
  `ready` / `failed`), so e2e can wait for `ready` (PLT-033 AC 8a).
- **Storage persistence:** after the first `ready`, call `navigator.storage.persist()` once,
  best effort, never prompting. This folds CTO-014's `persist()` criterion into this ADR.
- **Offline or failure:** nothing is retried in a loop. The next app start or course switch
  tries again.

### 4. Versions, cleanup and eviction

- **On `activate`:** the service worker deletes every `lessons-<courseId>-v<n>` cache whose
  `n` isn't the current version of that course. The versions are compiled into `sw.ts` from
  the course manifests, as `pwa-config.ts` does today. The active course is re-warmed on the
  next app start (§3). Progress in IndexedDB is never touched (PLT-033 AC 7).
- **Eviction:** keep at most **two** course caches, the active course and the most recently
  active other one, so switching back and forth stays offline-capable.
  - When a third course is warmed, the least recently active cache is deleted.
  - The service worker records the last-active time per course in a small
    `course-cache-meta` cache entry.
  - There is no time-based eviction.

### 5. Offline cases (PD-105 UX)

- **Active course, cold start offline, after one online visit:** every lesson opens. The
  shell is precached and the course cache is `ready`.
- **The network drops while the active course is still warming:** cached lessons open.
  Others take the existing offline route: the `/offline` fallback, or the lesson route's
  offline error with "Back to Learn". No new copy unless CON-003 adds it.
- **Switching offline to a course that isn't cached:** allowed. The setting changes, and Learn
  renders from bundled course data (the manifests are in the shell bundle). Its lessons take
  the offline route above until the device has been online once (PLT-033 AC 6).

### 6. Hidden courses (PLT-030)

The warm-up always uses `settings.courseId`, never the course list. A device whose current
course is hidden still has it warmed. A hidden course that isn't current is never fetched,
because nothing asks for it (PLT-033 AC 9).

### 7. Budgets (ARCHITECTURE §13)

- **Build-time precache (shell): ≤ 1.0 MB gzip.** Measured at 0.63 MB, which leaves room to
  grow. The measurement script runs in PLT-022's CI, warn-only until PLT-022 is accepted.
- **Per-course runtime cache: ≤ 4.0 MB gzip.** `telc-b1-en-de` is 3.50 MB today and is the
  one to watch. One lesson chunk stays ≤ 15 KB gzip.
- First visit for a new `en-de` learner: about 1.4 MB gzip instead of 6.1 MB.

### 8. CTO-014's open criteria

- **Audio cache per course, warming one lesson ahead:** kept for PLT-031. Audio is blocked on
  the TTS licence (PRD Q7). PLT-031 reuses §2's naming (`audio-<courseId>-v<n>`) and §3's
  message channel.
- **`persist()`:** folded in (§3).
- **"Every lesson chunk of every course ≤ 3 MB":** replaced by §7's per-course budget.

### 9. Tests PLT-033 adds (its AC 8)

- **`pwa-prod` e2e:**
  - (a) Fresh install, onboard `en-de`, wait for `data-course-cache="ready"`, go offline,
    reload, open a lesson from the first, a middle and the last unit (first exercise
    visible).
  - (b) The built `sw.js` manifest has no `/lesson/`, `/chunks/lessons/` or `/images/` URL.
  - (c) Switch to `einbuergerung-en-de` online, wait for `ready`, go offline, open lesson 1
    and a question with an image.
- **Unit:** the manifest transform filter; the warm-up queue (concurrency 4, skip cached,
  `ok` only); version cleanup; eviction keeps two.
- `topics-offline` and `lesson-offline` keep passing, with only the `ready` wait added.

### 10. Contracts

No contract change. Course ids and `course.version` already exist in `Course`. The messages
in §3 are internal to `src/lib/offline` and `src/app/sw.ts`, not a data-layer contract.

## Consequences

- The first visit falls from 6.08 MB in 1624 requests to about 1.4 MB for `en-de`, and to
  about 4.1 MB for `telc-b1-en-de`.
- Offline now depends on the warm-up finishing once per course and version, not on the install
  alone. The `ready` signal makes this visible and testable.
- `next.config.ts` gains a small webpack plugin (course cache manifests). The cto owns it, and
  PLT-033 can ask for changes.

## Alternatives considered

- **Precache only the active course at install:** the precache is fixed at build time and is
  the same for every learner, so the choice isn't known yet. Rejected.
- **Runtime caching on first use only (no warm-up):** lessons the learner hasn't opened
  wouldn't work offline, which breaks PD-105. Rejected.
- **Drop prerendered lesson pages and render lessons on the client only:** would save 2.6 MB,
  but it is a larger routing change and loses the cold-start deep link. It may come back later
  as a PLT-022 finding. Rejected for now.
