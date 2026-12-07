# PM-ACC8: Release acceptance for v0.6.0 "Accounts and sync" on the live app
**Owner:** pm (+ **owner checks**) · **Priority:** P0 · **Date opened:** 2026-12-06 ·
**Depends on:** CTO-024 (hosted project, env on Render), FIX-017 and FIX-018 merged and deployed
for the final run · **Milestone:** v0.6.0 · **Decisions:** PD-085, PD-087, PD-089, PD-091,
PD-094 · **Lifecycle:** `ORCHESTRATOR.md` step 5 ("Accept")

## User story
As a learner, I want to create an account, confirm it from my inbox, keep everything I did as a
guest, and carry on on another device, so that my German progress is never lost; and as the
owner, I want proof of that on the real app before we call it v0.6.0.

## Scope and method
- **What is accepted here:** CTO-025 (merged in part A; its acceptance was moved here by
  PD-091), CTO-024 (hosted project), and the learner flows of PLT-010, 012 … 017 **on the live
  app with the owner's hosted Supabase** (they were accepted on local Supabase in PM-ACC7).
  FIX-017 and FIX-018 get their own PASS / FAIL in their ticket files; items H1 … H3 below
  re-check them live.
- **Email only** (PD-091). Google sign-in (PLT-011) and onboarding "I already have an account"
  (PLT-018) are v0.6.1 and are **not** checked. A returning learner on a new device onboards
  first, then uses Profile → "Log in".
- **Where:** the production URL served from Render, built with `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` set (accounts on). Section A uses a build **without** them
  (CI's default e2e projects or a local `npm run build && npm run start`).
- **Who:**
  - **pm / orchestrator browser run:** anything a Chromium session at 375 × 667 / 375 × 812 can
    do on the live URL, plus reading code, CI runs and the cto's smoke-test record.
  - **owner check:** needs a real inbox, a real phone, production dashboards (Supabase, Render)
    or the installed PWA. The owner's reply, relayed by the orchestrator, is the evidence. The
    owner uses their own test addresses; **no address, password or key is written into this
    file, a PR or chat**. Never share the service-role key or the database password.
- **Test accounts:** **T1** (new, created in B1), **T2** (existing account with progress, used
  in C4). Test data can be deleted by the owner in the Supabase dashboard afterwards.
- **Email sending limit:** the built-in Supabase sender allows only a few auth emails per hour
  (a custom sender is owner item O5, before the public launch). Space out B and E. A "Too many
  attempts. Please wait a minute and try again." message caused by that limit is the correct
  rate-limit copy (PLT-010 AC 5), **not** a FAIL; retry later.
- **Verdicts:** PASS · PASS (note) · FAIL (becomes a `fix/` ticket) · N/A (with reason).
  **Blocking rule (PD-094):** a FAIL that can lose progress or lock a learner out (sign-up,
  confirmation, log-in, migration, sync, reset) blocks the `v0.6.0` tag and is P0; other FAILs
  become `fix/` tickets the pm may mark as not blocking.

## Preconditions (record before running)
| # | Check | Who | Result |
|---|---|---|---|
| P1 | Supabase → Authentication → URL configuration: **Site URL** is the production URL (not `localhost`); **Redirect URLs** include `<production URL>/auth/callback` (and the preview URL if used) | owner check | |
| P2 | Supabase auth settings: email confirmation **on**, minimum password length 8, anonymous sign-ins **off** (CTO-024 AC 3) | owner check | |
| P3 | Render: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` set, the deploy after setting them finished, and the live build is the expected `main` commit (record the commit) | owner check | |
| P4 | Hosted migrations match `main` (all 9), RLS on (CTO-024 AC 2; reported done 2026-12-06) | cto record | |
| P5 | FIX-017 and FIX-018 merged and in the deployed commit (needed for the **final** run only; a first run may happen without them, PD-094) | pm | |

## Acceptance checklist

### A. Accounts off (nothing breaks without the variables)
1. A build without the Supabase variables shows no "Log in", "Create account", "Save your
   progress" or Account rows anywhere; `/sign-up`, `/log-in`, `/reset-password`,
   `/reset-password/new` and `/auth/callback` redirect to Learn. — pm (code + build)
2. That build makes **zero** requests to a Supabase host during onboarding, a full lesson,
   Practice, Profile and a reload (`accounts-flag.spec.ts` green on the release commit). — pm (CI)
3. Guest learning on that build is unchanged: onboarding, lesson 1 with results, XP, streak,
   daily goal, Practice, Review, Topics, offline lesson (the default e2e projects incl.
   `pwa-prod` green on the release commit). — pm (CI)

### B. Sign up and the confirmation link
1. On the live app, a guest with **one finished lesson** sees "Save your progress" after the
   results screen's Continue, and "Create account" opens `/sign-up` (PLT-013 AC 1). — pm
2. Signing up as T1 shows "Check your inbox" with "Open the link we sent to <email> to finish
   creating your account." and "Back to Learn"; the learner stays a guest and their XP and
   finished lesson are unchanged (PLT-010 AC 7). — pm (up to the screen) / **owner check** (with
   a real address)
3. The confirmation email arrives within 5 minutes, comes from the configured sender, and its
   link points to the **production domain** (not `localhost`, not a preview URL). — **owner
   check**
4. Opening the link **in the same browser** where the guest signed up goes through
   `/auth/callback` and ends signed in on the app (no error page, no raw error text, no
   redirect to another site). — **owner check**
5. Right after B4, "Saving your progress…" shows, then "Your progress is saved." with
   "Continue"; Profile shows "Signed in as <T1 email>" and a sync line of "All progress saved"
   (or saving, then saved) (PLT-013 AC 5–6, PLT-016). — **owner check**
6. Opening the confirmation link **a second time**, or after it expired, shows a kind message
   with a way forward (log in or request a new link), never a blank page or raw error. — **owner
   check**
7. Opening the confirmation link in a **different browser or the mail app's in-app browser**:
   the account is confirmed; that browser is either signed in or shows a kind message with a
   route to log in. Then logging in as T1 on the **original** device still migrates its guest
   progress (C1). Record which outcome happens. — **owner check**
8. Before confirming, logging in as T1 does not sign in and does not reveal more than a kind
   message (no raw "Email not confirmed" text from the server). — **owner check** (record the
   exact wording; a PASS (note) if it is kind but generic)

### C. Guest progress migrates
1. After B5, on the same device: total XP, streak, finished lessons and path frontier, hearts,
   daily goal, start level, goal date (if set) and the Practice Review count are the **same as
   before sign-up** (compare against screenshots taken before B2). — **owner check** (pm can do
   it on a preview if the owner provides a test inbox flow)
2. The Supabase dashboard shows one `lesson_results` row per lesson the guest had finished, and
   one `settings` row for T1. — **owner check**
3. Reloading the app and reopening it from the installed PWA icon keeps T1 signed in with the
   same progress (PLT-010 AC 10). — **owner check**
4. **Into an existing account:** a new guest on a second browser finishes 1 lesson the account
   T2 hasn't done, then Profile → "Log in" as T2: Learn shows T2's lessons **and** the guest's
   lesson as done, total XP = sum of both (PLT-013 AC 11). — **owner check**
5. A guest who has **not** played a lesson and logs in as T1 gets T1's progress, not an empty
   or reset account (PD-087 adopt rule, PD-091 #3). — pm / **owner check**

### D. Log out and log in
1. Signed in and online with everything synced, Profile → "Log out" asks "Log out on this
   device?" ("Your progress is saved to your account. This device will start fresh.");
   confirming opens onboarding's welcome step; Profile afterwards shows "Guest" and 0 XP; the
   browser's Back button doesn't show T1's data (PLT-017 AC 3, 5). — pm / **owner check**
2. Logging back in as T1 on that device (onboard, then Profile → "Log in") brings back all of
   T1's progress within 10 s, without a reload (PLT-017 AC 7, PLT-015 AC 4). — pm / **owner
   check**
3. Wrong password shows "That email and password don't match." and nothing else changes
   (PLT-010 AC 6). — pm
4. Offline with **one** unsynced result, "Log out" shows the warning with "1 result hasn't been
   saved to your account yet. If you log out now, it'll be lost.", "Stay logged in" focused;
   "Stay logged in" keeps the result, which then syncs when back online (PLT-017 AC 4, FIX-017
   AC 4). — pm / **owner check**

### E. Password reset
1. `/log-in` → "Forgot password?" → `/reset-password`; sending for T1 **and** for an address
   with no account shows the same sentence "If there's an account for <email>, we've sent a link
   to reset your password." (PLT-012 AC 2). — pm
2. The reset email for T1 arrives, its link points to the production domain, and opening it goes
   through `/auth/callback` to `/reset-password/new`. — **owner check**
3. Setting a new password shows "Your password has been changed.", signs T1 in and goes to
   Learn; after logging out, the **old** password fails and the new one works (PLT-012 AC 4).
   — **owner check**
4. Opening the same reset link again shows "This link has expired. Request a new one." with
   "Request a new link" (PLT-012 AC 5). — **owner check**

### F. Sync between two devices
1. Device 1 (e.g. the owner's phone, installed PWA) and device 2 (e.g. a laptop browser) are
   both signed in as T1. A lesson finished on device 1 shows as done on device 2 after focus,
   the 60 s tick or a reload, and device 2's total XP rises by exactly that lesson's XP
   (PLT-015 AC 6). — **owner check**
2. The reverse direction (device 2 → device 1) works the same way. — **owner check**
3. Changing the daily goal (and, if used, the goal date) on one device shows on the other after
   its next sync; neither device loses its other course's goal date (PLT-015 AC 2, 8; CTO-025
   AC 2). — **owner check**
4. A day played only on device 2 counts for the streak shown on device 1 (PLT-015 AC 7).
   — **owner check** (needs two calendar days; may be recorded as PASS (note) from the e2e if
   the owner can't wait a day)
5. The `accounts` e2e project (incl. the two-device test) runs green against the live or
   preview deployment, or its deviations are listed by the cto (CTO-024 AC 6). — cto record

### G. Offline still works
1. Signed in, with the network off (airplane mode on the phone): the app opens from the home
   screen icon, a cached lesson can be played to the results screen, and XP, streak and daily
   goal update (PLT-010 AC 10). — **owner check** (pm may check the browser part with DevTools
   offline)
2. While offline, Profile's sync line says "You're offline. 1 result will sync when you're back
   online." (singular), and with only a settings change pending, "You're offline. Your changes
   will sync when you're back online." — never "0 results" (FIX-017 AC 1–2). — pm / **owner
   check**
3. Back online, the result syncs without any action (line returns to "All progress saved") and
   appears on the other device (F1). — **owner check**
4. Offline, `/sign-up` and `/log-in` show "You're offline. Connect to the internet to sign up
   or log in." with the button disabled; guest learning is unaffected (PLT-010 AC 8). — pm

### H. Fixes re-checked live (final run)
1. FIX-017 copy as in D4 and G2. — pm
2. FIX-018: while "Saving your progress…" shows (B5 or C4), Tab and Shift+Tab never reach
   anything outside the overlay; after it closes, focus is on the page heading. — pm (keyboard
   on desktop Chromium)
3. No serious or critical axe violations on `/sign-up`, `/log-in`, `/reset-password`, "Check
   your inbox", the saving overlay, "Your progress is saved." and Profile signed in, at 375 ×
   667, on the live app. — pm

### I. Security and privacy
1. RLS: signed in as T1, the app (and a direct REST call with T1's token) can't read T2's rows
   (CTO-024 AC 5, cto smoke test). — cto record
2. No service-role key, database password or test-account password appears in the repository,
   CI logs, PR descriptions or this file (CTO-024 AC 7). — cto record + pm grep of this branch
3. The live build's network requests go only to our own origin and the configured Supabase
   project (no other third party added by accounts). — pm

### J. CTO-025 and CTO-024 criteria
1. CTO-025 AC 1 … 9 (ADR-020 and flag, settings merge rule, `.env.example`, local harness,
   `accounts` e2e project, RLS / RPC database tests, contract additions, email-confirmation flow
   on local, gates): verdict per criterion in `CTO-025.md`. — pm (docs + code)
2. CTO-024 AC 1 … 7 (runbook, migrations, auth settings, env on Render, smoke test record, e2e on
   the deployment, secret check): verdict per criterion in `CTO-024.md`, using P1 … P4 and the
   cto's smoke-test record. — pm

## Results

| Item | Verdict | Who | Notes |
|---|---|---|---|
| P1 … P5 | | | |
| A1 … A3 | | | |
| B1 … B8 | | | |
| C1 … C5 | | | |
| D1 … D4 | | | |
| E1 … E4 | | | |
| F1 … F5 | | | |
| G1 … G4 | | | |
| H1 … H3 | | | |
| I1 … I3 | | | |
| J1 … J2 | | | |

## Release decision
**v0.6.0 is ready for release** when every item above is PASS, PASS (note) or N/A with a
reason, or a FAIL whose `fix/` ticket the pm marks as not blocking under the PD-094 rule; and
FIX-017, FIX-018, CTO-024 and CTO-025 are accepted. Then the cto cuts `v0.6.0` (`CHANGELOG.md`
0.6.0: "Accounts: sign up with email, keep your guest progress, sync across devices; Google
sign-in follows in a later release"; `package.json` `0.5.6 → 0.6.0`; tag `v0.6.0`).

## Out of scope
- Google sign-in, onboarding log-in (v0.6.1, PD-091)
- Custom email sender (owner item O5, before the public launch)
- Account deletion and the privacy page (v1.0.0 launch gate, PLT-032, PLT-020)
- Leagues (Phase 2)

## UX notes
No new screens. States to look at while running: **loading** ("Creating your account…",
"Sending…", "Saving your progress…"), **empty** (fresh guest after log-out), **error** (wrong
password, expired link, offline, rate limit), **success** ("Check your inbox", "Your progress is
saved.", "Your password has been changed.").

## Review
_(pm fills in the Results table; owner checks are recorded with the date the orchestrator
relayed them)_
