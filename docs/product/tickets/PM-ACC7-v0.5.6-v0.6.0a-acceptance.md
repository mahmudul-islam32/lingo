# PM-ACC7: Release acceptance for v0.5.6 "Life in Germany topics" and v0.6.0 part A (accounts, flag off)
**Owner:** pm · **Date:** 2026-12-03 · **Branch:** `docs/pm-acc7-v056-v060a` ·
**Lifecycle:** `ORCHESTRATOR.md` step 5 ("Accept") · **Decisions:** PD-085, PD-086, PD-087,
PD-088, PD-089 … PD-091 · **Release branch:** `chore/release-v0.5.6` (not yet cut)

## Scope and method
- **v0.6.0 part A:** `main` at `527d9c7`, read file by file: PLT-010 (#134), PLT-013 (#135),
  PLT-014 (#136), PLT-015 (#137), PLT-017 (#138), PLT-012 (#139), PLT-016 (#140). Code in
  `src/features/auth`, `src/features/profile`, `src/app/(auth)`, `src/app/(tabs)/profile`,
  `src/app/_shell/SyncBootstrap.tsx`, `src/lib/sync`, `src/lib/supabase`; tests in
  `src/**/__tests__`, `tests/e2e/accounts-flag.spec.ts` and `tests/accounts/*.accounts.spec.ts`.
- **v0.5.6:** CON-005 (#141, being merged) read on `docs/con-005-topics-mapping`
  (`content/courses/en-de/topics.json`, the `BUNDLED_CONTENT.topics` line, the final table in
  `CON-005.md`). GAM-016 read on `feature/gam-016-topics-screen` at `94f2c76` (PR not opened
  yet). CTO-023 and FIX-015 are on `main` and were never accepted, so they are reviewed here
  too, because v0.5.6 can't ship without them.
- I didn't run commands myself.
- **Run evidence (cto):** CI's "Accounts (local Supabase)" job ran the `accounts` Playwright
  project against a real local Supabase (email confirmation on, mail read from the local mail
  UI) and was green on every merge #134 … #140. The default e2e projects (no Supabase
  variables, so accounts are off) were green on the same merges, including
  `accounts-flag.spec.ts`.
- **Not tested anywhere yet:** a hosted Supabase project. CTO-024 waits on owner items O2 and
  O4 (O1 too). Everything below is "accepted on local Supabase"; the hosted re-check is part
  of CTO-024 (PD-087).
- **Out of this review:** PLT-011 (Google) and PLT-018 (onboarding "I already have an account")
  are deferred by the owner (PD-091). CTO-025 is merged but its acceptance moves to PM-ACC8,
  together with CTO-024, because it only matters for the v0.6.0 release.
- **No screenshots.** The verdicts rest on the code and the RTL / e2e tests named below.
- **Verdicts:** PASS · PASS (note) · FAIL (becomes a `fix/` ticket).

## Summary

| Ticket | Verdict | Notes |
|---|---|---|
| PLT-010 Email sign-up / log-in, session, accounts flag | **Accepted** (13 of 13 PASS) | AC 1's e2e covers `/sign-up`, `/log-in`, `/auth/callback`; the two reset routes redirect in code (note) |
| PLT-013 "Save your progress" prompt, guest → account migration | **Accepted** (12 of 12 PASS) | AC 5 and AC 12 notes → **FIX-018** (overlay not inert; no axe run on the saving and failure states). Gates the flag, not v0.5.6 |
| PLT-014 Sync push | **Accepted** (11 of 11 PASS) | AC 2 note: a lesson finished *during* a running round waits for the next trigger (≤ 60 s). AC 3 follows ADR-020 §5 order |
| PLT-015 Sync pull, second device | **Accepted** (10 of 10 PASS) | AC 8: fallback for a course B doesn't offer isn't tested on its own (note) |
| PLT-017 Log out, Account rows | **Accepted** (10 of 10 PASS) | AC 4 copy: "1 result hasn't … they'll be lost" → **FIX-017** |
| PLT-012 Password reset | **Accepted** (8 of 8 PASS) | — |
| PLT-016 Profile account card, sync line | **Accepted** (8 of 8 PASS) | AC 3 gap in *my* ticket: offline with only a settings / profile / hearts change pending reads "0 results will sync" → **FIX-017** |
| CTO-023 Topics contract, loader, content test | **Accepted** (7 of 7 PASS) | — |
| CON-005 Topic mapping (pm) | **Accepted** (8 of 8 PASS) | Self-review of pm content; AC 6 rests on #141's CI |
| GAM-016 Topics screen and Practice card | **Accepted** (20 of 20 PASS) | AC 1 accessible name deviation **accepted** (PD-090). AC 19's e2e skips without `topics.json`, so it must run on the merge after #141 (release gate). Test hardening → **FIX-019** |
| FIX-015 Review error state says "Back" | **Accepted** (5 of 5 PASS) | Shipped in #127 |

**Release plan (PD-089): one release, `v0.5.6`.** It contains the topics (CTO-023, CON-005,
GAM-016) and FIX-015, built from a `main` that also contains v0.6.0 part A **dark**. With the
Supabase variables unset (production today), part A shows nothing and sends nothing, so it is
not a learner-facing change and doesn't earn a version. **`v0.6.0` stays reserved** for the
release in which accounts are switched on, after CTO-024's hosted smoke test (PD-087). No
`v0.6.0-alpha` or second tag now.

**Release gate for the cto (`chore/release-v0.5.6`):**
1. #141 (CON-005) is on `main` **before** GAM-016's PR is merged, and GAM-016's PR CI runs on
   a base that contains `content/courses/en-de/topics.json`. In that run (and on the release
   commit) the test "AC19: Practice → topic → Locked has no link → play Up next → count +1"
   in `tests/e2e/topics.spec.ts` must be **passed, not skipped**.
2. `tests/e2e/accounts-flag.spec.ts` green on the release commit (no auth UI, auth routes go
   to Learn, zero Supabase requests), and the production build is made **without**
   `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Usual checklist: CI green incl. `pwa-prod`; `package.json` `0.5.5 → 0.5.6`; tag `v0.5.6`.

**Nothing must be fixed before v0.5.6.** FIX-017 and FIX-018 are only visible with accounts on,
so they gate **CTO-024 / switching the flag on** (PD-091), not this release. FIX-019 is test
hardening, P2, not blocking.

Suggested CHANGELOG lines (cto's wording wins): "Practice has a new 'Life in Germany' card:
7 everyday topics (registering your address, the doctor's, the supermarket, bus and train,
your flat, work, letters and forms), each listing its A1 / A2 lessons with the same Done /
Up next / Open / Locked state as the path. Locked lessons stay locked." Under "Internal": "Accounts
and sync (email sign-up, log-in, password reset, guest migration, sync, log-out) are merged
but disabled in this build; they switch on with v0.6.0." Under "Fixed": FIX-015.

---

## PLT-010: Supabase client, email sign-up and log-in, session

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS (note) | `lib/supabase/config.ts` `accountsEnabled()` needs both variables; `client.ts` imports supabase-js only behind the literal `process.env.NEXT_PUBLIC_*` check (not in a guest bundle). Every `(auth)` page calls `redirect("/")` without the flag (`sign-up`, `log-in`, `auth/callback`, `reset-password`, `reset-password/new`). `accounts-flag.spec.ts` (default project): no auth link or button on Learn, Practice, Profile or after a lesson, no dialog, `/sign-up` / `/log-in` / `/auth/callback` land on Learn, **zero** requests matching a Supabase host or `/auth|rest|realtime|storage|functions/v1/`. Note: the two reset routes are not in that e2e; their redirect is the same one line. |
| 2 | PASS | `EmailAuthForm` + `SignUpScreen`; RTL "criterion 2" (labels, hint as accessible description, "Create account", "Already have an account?" + "Log in" → `/log-in`). |
| 3 | PASS | `validation.ts`; `fields.tsx` links hint and error with `aria-describedby`; RTL: invalid email focused with "Enter a valid email address.", short password focused with "Use at least 8 characters.", `signUp` never called. |
| 4 | PASS | `sending` ref + disabled button; RTL "Creating your account…" disabled and a second Enter sends nothing; "Logging in…" on log-in. |
| 5 | PASS | `AUTH_ERROR_MESSAGES` per `AuthErrorCode`, never server text; RTL `it.each` for email taken (with "Log in instead"), rate limit and network; the "no identities" answer of a confirmed-email project also maps to `email_taken`. |
| 6 | PASS | "That email and password don't match." (RTL checks the raw "Invalid login credentials" never shows; e2e with a wrong password). "Forgot password?" → `/reset-password` is present now that PLT-012 is merged. |
| 7 | PASS | `CheckInbox`: heading focused, the exact sentence with the email, "Back to Learn" → `/`; session store stays `signed-out` (RTL); e2e against local Supabase shows the screen and no stored session. |
| 8 | PASS | Offline: the exact message (`role="status"`) and a disabled submit on both screens (RTL, incl. re-enable on `online`). Guest learning isn't touched. |
| 9 | PASS | Toggle `aria-pressed` / `aria-controls`; `autocomplete` `email`, `new-password`, `current-password` (RTL). |
| 10 | PASS | `session-store.ts`: `persistSession` + `autoRefreshToken`; `useSession()` gives `signed-out | signed-in | expired`; an unrequested `SIGNED_OUT` or an account device without a session is `expired` (6 unit tests). e2e: reload keeps the session after sign-up and log-in. Offline lessons while signed in: `sync-push.accounts.spec.ts` plays 3 lessons offline. |
| 11 | PASS | `finishSignIn()` stores the session, then runs the account switch (PLT-013); `safeNextPath` guards `next` (RTL: `/profile` followed, `https://evil.example` and `//evil.example` ignored). |
| 12 | PASS | RTL with a fake auth client for 2–9; `email-auth.accounts.spec.ts`: sign up → mail link → still signed in after reload; log in with an existing user; wrong password message. |
| 13 | PASS (note) | e2e at 375 × 667: no horizontal scroll, every visible input, button and link ≥ 48 px, axe on sign-up, check-inbox, log-in and the error. "Submit reachable with the keyboard open" follows from `AuthLayout` (normal page scroll, no fixed footer); not asserted by a test. |

## PLT-013: "Save your progress" prompt and guest → account migration

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | `save-progress-prompt.ts`: thresholds `[1, 5]`, review results excluded, stored per device; dialog copy and links exact (`SaveProgressDialog`). e2e: opens after lesson 1's Continue, not after lesson 2. RTL "opens after the 1st and the 5th lesson, then never by itself"; a long-time guest who passed both sees it once. |
| 2 | PASS | `offerSaveProgress` returns early without the flag, offline or signed in; opens on Learn after Continue (never in a lesson); closes if the device goes offline; Not now / Esc / close (RTL, focus return through `Dialog`). |
| 3 | PASS | `account-switch.ts`: snapshot → `buildGuestMigrationPayload` (profile, settings incl. `startLevel` / `goalPlans`, hearts, every result incl. `kind` / outcomes) → `migrate_guest_to_account`. Unit tests in `account-switch.test.ts` and `migrate.test.ts`. |
| 4 | PASS | `planAccountSwitch`: no settings → adopt; log-in with 0 results → adopt (unit tests). |
| 5 | PASS (note) | `AccountSwitchOverlay` covers the app with "Saving your progress…" (`role="status"`) and Lumi; focus moves to it. **Note:** the app under it isn't `inert`, so a keyboard user could Tab to a link below it. On the sign-in screens there is no lesson link under it; only the automatic retry on app start can sit over Learn. Data stays safe (a result saved meanwhile keeps its own queue record and is pushed as the account). → **FIX-018**. |
| 6 | PASS | Identity becomes the account and the guest's queue ids from the snapshot are dropped; pull through `onAccountSwitched`; "Your progress is saved." with Continue (RTL, e2e). |
| 7 | PASS | `save-progress.accounts.spec.ts` "nothing is lost": `progressView` before = after (Learn header incl. XP / streak / hearts, daily goal, completed nodes, up-next node, Review card text, Profile stats, settings rows incl. start level and goal date), also after a reload; 2 `lesson_results` rows; server settings hold `start_level` and `goal_plans`. |
| 8 | PASS | Failure copy + "Try again" (RTL); nothing changes locally (unit test); `AccountSwitchRetry` retries on start and `online` while signed in. |
| 9 | PASS | Unit test "a retry after a lost response sends the very same payload"; RPC dedupe in CTO-025's DB tests; e2e reload leaves 2 rows. |
| 10 | PASS | Already-account → nothing; another account → signed out with "Log out in Profile first" (unit test). |
| 11 | PASS | e2e (database) A, B + B', C → 4 rows, XP 50; screen check in PLT-015's e2e. |
| 12 | PASS (note) | Dialog: labelled, focus trapped (RTL), fits 375 × 667, 48 px controls, axe (e2e); axe on the success state (e2e). **Note:** no axe run on the **saving** and **failure** states. Their markup is a heading / status line, one button and one link, so I expect no violation, but it isn't evidenced → **FIX-018**. |

## PLT-014: Sync engine, push

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | `engine.ts`: a guest identity returns before any transport call (unit "a guest device sends nothing"); `getSyncEngine()` is `null` without the flag; flag e2e sees zero requests. |
| 2 | PASS (note) | `runtime.ts`: start, `online`, 2 s debounce after an enqueue, 60 s while visible, plus `visibilitychange` (unit test with fake timers). **Note:** an enqueue that happens *while a round runs* only refreshes the counts (so the engine's own writes don't loop); that record waits for the next trigger, at most 60 s. Not a learner-visible problem; the cto may refine it. |
| 3 | PASS (note) | Order per ADR-020 §5: the latest `settings` / `profile` / `hearts` record (coalesced), then results by `createdAt` in batches of 100 (unit "sends the latest one-row records first, then results by createdAt"). The ticket's "createdAt ascending" is refined by the ADR, which the ticket references for the mapping. Legacy `goalPlan` never sent (mapping test). |
| 4 | PASS | 2xx / duplicate removes; network / timeout / 5xx keep with `backoffDelayMs` (±20 %); a 4xx batch is retried one by one, only the bad record `rejected` with `lastError` ≤ 500 chars (unit tests). |
| 5 | PASS | 401 → one refresh → still 401: records stay pending, status `error`, `paused: "session-expired"`, `markExpired()`; `SyncBootstrap` resumes on the next sign-in (unit tests). |
| 6 | PASS | `sync-push.accounts.spec.ts`: re-queued results after a lost response leave 3 rows; server XP = device XP after reload. |
| 7 | PASS | Web Lock / lease (`lock.ts`); unit "two engines on one store send each record once"; e2e two tabs push once. |
| 8 | PASS | e2e: signed in, offline, 3 lessons, online → 3 rows within 10 s, queue empty. |
| 9 | PASS | `status()`, `subscribe()`, `useSyncStatus()` (status, pending count, `lastPushAt`); `syncNow()` catches every error (unit). |
| 10 | PASS | Logs carry ids, kinds and codes only (`reject`, `mapAuthError` test checks no email); rejected records stay in IndexedDB `syncQueue` (visible in dev tools). |
| 11 | PASS | `engine.test.ts`, `runtime.test.tsx`, `transport.test.ts`, `mapping.test.ts` cover the listed cases; CI green. |

## PLT-015: Sync engine, pull and the second device

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | `pull.ts`: after every push round, after a switch, at log-in; `(created_at, id)` cursor, 1,000 a page until a short page (unit "pages past 1,000 rows with the same created_at (1,200 results)"). |
| 2 | PASS | Union by id, never update / delete; LWW with a newer pending local record kept; each row zod-parsed, invalid skipped and reported (unit tests). |
| 3 | PASS | Cursors written in the same Dexie transaction as the merge; unit "a failed or offline pull leaves the cursors as they were". |
| 4 | PASS | `onSynced` → `refreshDeviceData()` (profile store + query invalidation); e2e shows A's XP update without a reload. |
| 5 | PASS | `sync-pull.accounts.spec.ts`: A plays 3 lessons and sets A2 + a goal date; B logs in → `progressView(B)` equals A's (completed nodes, up next, XP / streak header, daily goal, Review card, Profile stats and settings incl. start level and goal date). |
| 6 | PASS | Same e2e: a lesson on B appears completed on A after an `online` trigger, A's XP equals B's. |
| 7 | PASS | Unit "a day played only on the other device counts for the streak here". |
| 8 | PASS (note) | Settings incl. `courseId` and normalized `goalPlans` are applied (unit + e2e). A course B's build doesn't offer falls back through the existing course resolution (unchanged since PLT-025); there's no test of that case with pulled settings. |
| 9 | PASS | e2e "an existing account and a guest: Learn shows A, B and C done", XP 50. |
| 10 | PASS | `pull.test.ts` covers union, LWW both ways, pending-local-wins, invalid row, cursor on failure, and the fresh-device profile case. |

## PLT-017: Log out and the Account settings rows

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | `AccountRows`: only with the flag and an `account` identity; "Account" heading, read-only Email row, Log out row (e2e shows the email). |
| 2 | PASS | `prepareLogOut`: `syncNow()` raced against 10 s; the row says "Saving your progress…" meanwhile (unit test). |
| 3 | PASS | Nothing unsynced → "Log out on this device?" with the exact text, Cancel / Log out (e2e). |
| 4 | PASS (note) | Unsynced → `alertdialog`, "Stay logged in" primary and focused, "Log out anyway" danger (e2e offline). **Copy note:** in the singular it reads "1 result hasn't been saved to your account yet. If you log out now, **they'll** be lost." ("it'll"); and when only a settings change is unsynced it says "Some changes haven't been saved…", a sensible addition the ticket didn't cover. → **FIX-017** (copy only). |
| 5 | PASS (note) | `logOut`: local sign-out, `deleteLocalData()`, device keys cleared, other tabs told, `location.replace("/onboarding")`; `DeviceResetWatcher` reloads a bfcache page. e2e: onboarding's "Get started", Back doesn't show the old XP. "Profile shows Guest and 0 XP" is covered by the unit test (fresh guest) and onboarding gating, not asserted on Profile. |
| 6 | PASS | `signOutLocal` clears the stored session even when the request fails (unit); offline log-out path allowed with the warning (e2e reaches the warning offline). |
| 7 | PASS | e2e: log back in → the lesson is completed again, same XP. |
| 8 | PASS | No Appearance row (e2e); existing rows untouched. |
| 9 | PASS | `log-out.accounts.spec.ts`: both scenarios, the warning names "1 result". |
| 10 | PASS | `Dialog` with focus trap and Esc = close; buttons `size="lg"` (e2e ≥ 48 px, fits 667 px); axe on both dialogs. |

## PLT-012: Password reset by email

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | "Forgot password?" → `/reset-password` (RTL, e2e). |
| 2 | PASS | `requestPasswordReset` reports only rate limit / network; same sentence for unknown emails (RTL). |
| 3 | PASS | Recovery callback → `/reset-password/new`, two new-password fields, 8-character and mismatch messages, "Save new password" (RTL, e2e). |
| 4 | PASS | `updatePassword` then `finishSignIn` (log-in rules) and a flash toast "Your password has been changed." on Learn; e2e: old password refused, new one works. |
| 5 | PASS | Expired / used link → "This link has expired. Request a new one." with "Request a new link" (RTL; e2e with `otp_expired`). |
| 6 | PASS | Offline message and disabled button on both screens; rate-limit copy (RTL). |
| 7 | PASS | `password-reset.accounts.spec.ts`: mail from the local mail UI, new password, log out, log in. |
| 8 | PASS | e2e: `autocomplete="new-password"` on both, no horizontal scroll, axe on request, sent and mismatch states. |

## PLT-016: Profile account card

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | `AccountCard` returns `null` without the flag (RTL); existing Profile tests unchanged in CI. |
| 2 | PASS | Guest card under the stat tiles: title, text, "Create account" → `/sign-up`, "Log in" → `/log-in` (RTL, e2e). |
| 3 | PASS (note) | `syncLine()`: expired → "Log in again to keep syncing." + Log in (`/log-in?next=/profile`); offline with pending → "You're offline. <n> results will sync…" (singular "1 result"); error → "Sync paused…" + "Try now"; pending → "Saving…"; else "All progress saved" (RTL each state, e2e saved / offline / back). **Gap in my ticket:** `<n>` counts lesson results, but the line shows whenever *any* record is pending, so offline with only a daily-goal or start-level change it reads "You're offline. **0 results** will sync…". → **FIX-017**. |
| 4 | PASS | One `role="status"` `aria-live="polite"` node; a routine round with an empty queue keeps the same text (RTL). |
| 5 | PASS | `EmailText` middle-truncates with the full email in the accessible name (RTL with a 65-character email). |
| 6 | PASS | Header unchanged; `joinedAt` earliest wins in the pull merge (unit) and the server trigger. |
| 7 | PASS | RTL for 1–3 and the live-region rule; `account-card.accounts.spec.ts` signed in / offline "1 result" / back to "All progress saved" within 10 s. |
| 8 | PASS | e2e no horizontal scroll at 375 px, axe on guest, saved and offline states; states have text (+ icon), never colour alone; `Try now` is a default `md` button (52 px). |

## CTO-023: Topics as course data

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | `ADR-021-topics.md`: course data, `content/courses/<id>/topics.json`, loader, three alternatives. |
| 2 | PASS | `contracts/topics.ts`: strict `TopicSchema` (slug id, title ≤ 30, description ≤ 90, 3–12 unique lesson ids), `CourseTopicsSchema` (≤ 12 topics, unique ids); limits in `CONTENT_RULES`; `topics.test.ts`. |
| 3 | PASS | `courseTopicsIssues` (own course, ids exist, ≤ 2 topics a lesson) run by `content.test.ts` per course, which also fails if a file isn't registered in `BUNDLED_CONTENT.topics` or the other way round; messages name topic and id. |
| 4 | PASS | `ContentRepository.getTopics` (`[]` without a file, validated like a lesson), `queryKeys.topics`, `topicsQueryOptions`; separate `import()` chunk, precached. |
| 5 | PASS | `german-topics-fixture.ts`: 2 topics, one mixing A1 and A2. |
| 6 | PASS | `ARCHITECTURE.md` §9, two lines. |
| 7 | PASS | CI green; `CONTRACTS_VERSION` 1, nothing in `/supabase`, no existing content file changed. |

## CON-005: Topic mapping (pm content, self-review)

Branch `docs/con-005-topics-mapping` (#141). The pm wrote this content, so this is a
self-review against the ticket; the lesson-by-lesson counts are in `CON-005.md` and PD-088.

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | `topics.json`: 7 topics in the required order, slug ids. |
| 2 | PASS | Every listed lesson has a reason of ≤ 15 words in the final table (scenario / title / tip, or ≥ half of 12 graded exercises). 6 draft lessons dropped, 4 added (PD-088). |
| 3 | PASS | 3, 7, 6, 8, 10, 8, 5 lessons; each list in path order (units ascending within A1, then A2); neither checkpoint listed. |
| 4 | PASS | Only `de-a2-u12-l2-documents` and `de-a2-u12-l3-if-you-have-questions` are in 2 topics; ids checked by the content test. |
| 5 | PASS | Longest title 24, longest description 83 characters; English, second person, no exam / "test" / "pass" / "certificate" words, no official form reproduced. |
| 6 | PASS | ADR-021 location; registered in `BUNDLED_CONTENT.topics` (the line ADR-021 assigns at merge); content test + Prettier in #141's CI. No other `/content` file changes. |
| 7 | PASS | `CON-005.md` "Final mapping" replaces the draft table. |
| 8 | PASS | No `topics.json` in `telc-b1-en-de`, `einbuergerung-en-de` or `en-es`. |

## GAM-016: Topics screen and the Practice card

Read on `feature/gam-016-topics-screen` `94f2c76`. The branch has no `topics.json` (CON-005 is
separate), so its e2e flow test skipped there; see AC 19.

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS (note) | `TopicsCardView`: one link to `/topics`, title, "Lessons for everyday situations", "7 topics". **Accessible name deviation accepted (PD-090):** "Life in Germany, Lessons for everyday situations, 7 topics" (visible text with sr-only commas) instead of the ticket's "Life in Germany, 7 topics", because axe `label-content-name-mismatch` / WCAG 2.5.3 needs the visible text in the name. RTL asserts the name and no `aria-label`. |
| 2 | PASS | Nothing while loading, on error or with 0 topics (RTL); e2e on `en-es`: no card, Review card still there. |
| 3 | PASS | h1, "Back" → `/practice`, the exact intro, rows in data order (RTL). |
| 4 | PASS | `button` with `aria-expanded` / `aria-controls`, title, description, "<done> of <total> done"; collapsed at first, Enter / Space, several open (RTL, e2e). |
| 5 | PASS | Lesson rows: title, "A1 · Unit 11", icon + text Done / Up next / Open / Locked (`TopicStateIcon`, `TOPIC_STATE_TEXT`). |
| 6 | PASS | `buildTopicViews` takes the nodes of `computePathNodes(course, completed, null, startLevel)` and Learn's `findFrontier`; unit tests for nothing done, start level A2, mid-A1 with 7 done, each lesson's state = its node's state. |
| 7 | PASS | Playable rows link to `lessonHref(id)` = `/lesson/<id>` (RTL, e2e). |
| 8 | PASS | Locked row is a `div`: no link, no tabindex, no handler; reads "<title>, A2 · Unit 12, Locked" (capital L, the visible label); e2e checks no focusable element and the URL redirect to Learn with "Finish the earlier lessons first." |
| 9 | PASS | `done` counts `done` states only; a lesson in 2 topics counts in both (unit). |
| 10 | PASS | Unknown ids dropped, total shrinks (unit). |
| 11 | PASS | Reads `["progress", courseId]` and `["settings"]` queries (RTL "finishing a lesson updates …"; e2e count 0 → 1 without a reload). |
| 12 | PASS | 7 skeleton rows with `role="status"` "Loading the topics" (RTL, axe). |
| 13 | PASS | Lumi, "We couldn't load the topics." (`role="alert"`), "Try again" refetches, "Back" → Practice (RTL for topics and course errors). |
| 14 | PASS | "There are no topics for this course yet." + "Back to Practice", nothing logged (RTL, e2e on `en-es`). |
| 15 | PASS (note) | Bundled data with `networkMode: "always"`; `/topics` added to the precached routes; `topics-offline.pwa.spec.ts` opens `/topics` offline with Practice active. The test only checks the heading, which every state shows → **FIX-019** asserts a topic row offline. |
| 16 | PASS (note) | Route `src/app/(tabs)/topics/page.tsx` (same URL; inside the tabs group so the nav shows), Practice `aria-current` on `/topics` (`nav-items.ts`, BottomNav test). Besides the route, `nav-items.ts` and `pwa-config.ts` (+ their tests) changed in `src/app`; both are needed for criteria 15 and 16. |
| 17 | PASS | `line-clamp-2`; e2e at 375 × 667: no horizontal scroll, topic button and lesson link ≥ 48 px, the last open topic's last row ends above the bottom nav. |
| 18 | PASS | RTL Tab order (Back, topic buttons, playable links); icon + text; axe in collapsed, expanded, loading, error, empty (RTL) and collapsed / expanded / empty with contrast (e2e). |
| 19 | PASS (note) | Unit / RTL as listed. The e2e flow exists and is right, but **skips while `topics.json` is missing**; it has to run on the merge after #141 (release gate 1). FIX-019 turns the skip into a failure. |
| 20 | PASS (note) | Reported green on the branch; re-checked by the PR's CI on top of #141. |

## FIX-015: The review error state says "Back"

| # | Verdict | Evidence |
|---|---|---|
| 1 | PASS | `PlayerError.tsx` `backLabel` (default "Back to Learn"); test "defaults the back button to exactly 'Back to Learn'". |
| 2 | PASS | `ReviewPlayer` passes `backLabel="Back"`; RTL exact name, `onQuit` once. |
| 3 | PASS | Visible text is the name in both cases (RTL exact-name queries). |
| 4 | PASS | `ReviewScreen.tsx` `backLabel="Back"` → `/practice`; the PLT-029 test now asserts exactly "Back". |
| 5 | PASS | Lesson route still "Back to Learn"; axe for both labels (`LessonPlayer.test.tsx`). |

## Product checks beyond the criteria

| Check | Result |
|---|---|
| Flag off = no change for learners (PD-087) | PASS: every account UI returns `null` or redirects without both variables; supabase-js isn't loaded; the prompt never opens; no Dexie version bump (`SCHEMA_VERSIONS` still has only version 1). |
| No goal plan or start level lost on log-in (PD-087 #4) | PASS: migration e2e keeps both; union e2e; ADR-020 §8 settings merge. |
| No account enumeration | PASS: reset always shows the same sentence; log-in never says which field is wrong. |
| No secrets in the app | PASS: only `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY`; the service-role key appears only in the local test harness. |
| Locked lessons stay locked from Topics (PD-064, PD-086 #3) | PASS: no link, URL still redirects. |
| Copy rules (PD-035, PD-051) | PASS: no exam words in topics; kind copy in auth errors. |
| Practice above the fold | Note: with the Topics card under the Review card, the first finished-lesson card on Practice now starts lower (about 530 px of 667 by layout). Not a criterion; added as input to PLT-023 (v1.0.0), with the GAM-015 AC 14 note from PM-ACC6. The card also appears a moment after Practice renders (it renders nothing while topics load). |

## FAIL and follow-up tickets raised
No criterion FAILs. Three follow-ups:
- **FIX-017** (dev-platform, P1, gates the accounts flag, PD-091): Profile account copy. The
  offline sync line must not say "0 results"; the singular log-out warning says "it'll".
- **FIX-018** (dev-platform, P2, gates the accounts flag, PD-091): make the app `inert` under
  the "Saving / Loading your progress…" overlay and run axe on the saving and failure states.
- **FIX-019** (dev-gamification, P2, not blocking): the topics e2e fails instead of skipping
  when `topics.json` is missing, and the offline test asserts a real topic row.

## Review
PM acceptance complete on 2026-12-03. **All eleven tickets accepted.** v0.6.0 part A is
accepted **on local Supabase**; the v0.6.0 release still needs CTO-024 on the hosted project,
FIX-017 and FIX-018, and PM-ACC8 (CTO-025 + CTO-024). **v0.5.6 is ready for release** once
GAM-016 is merged on top of CON-005 with the AC 19 e2e passing (gate above).

PM-VERDICT: ACCEPTED
