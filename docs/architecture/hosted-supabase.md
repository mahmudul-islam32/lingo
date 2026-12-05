# Hosted Supabase runbook (CTO-024, ADR-020)

This covers the hosted project for v0.6.0 accounts: how its schema is applied, which settings are
set by hand, and how to check it. The local harness is in [local-supabase.md](local-supabase.md).
The app stays guest-only, with no requests to Supabase, until the two public variables are set in
the production build (ADR-020 §1).

## Status (2026-12-05)

| Step                                     | State                                                                                                                           | By                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| O1 project, O2 secrets, O4 URL           | done                                                                                                                            | owner                                |
| Migrations dry-run, then apply           | **done**, both green (run `47512571824`); all 9 files in `supabase/migrations` show as applied in the Remote column             | orchestrator, at the owner's request |
| Verify (anon, no session)                | **done**: `profiles`, `settings`, `lesson_results`, `hearts_state` answer `42501` permission denied (grants and RLS hold)       | orchestrator                         |
| Auth: signup, email provider, confirm    | **done**: signup enabled, email provider on, email confirmation on                                                              | owner                                |
| Auth: Site URL and Redirect URLs         | in progress (owner, values in the table below)                                                                                  | owner                                |
| Render variables, rebuild                | in progress (owner): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` stays unset | owner                                |
| FIX-017, FIX-018 on `main` (PD-091 gate) | done (#147, #150)                                                                                                               | cto                                  |
| Production smoke test                    | **open**: "Smoke test on production" below; results go in the v0.6.0 release PR                                                 | owner + cto                          |
| PM-ACC8                                  | **open**: CTO-024, CTO-025, FIX-017, FIX-018 and the smoke test                                                                 | pm                                   |

**Owner decision (2026-12-05):** the owner switches accounts on in production now, by setting the
two Render variables, instead of after PM-ACC8 (which PD-089 / PD-091 planned). The PD-091 gate
(FIX-017 and FIX-018 on `main`) is met first, so the build that turns accounts on contains them.
PM-ACC8 and the smoke test therefore run on production, after the switch, and the v0.6.0 release
(CHANGELOG, version, tag) follows PM-ACC8. Until then production runs accounts on an untagged
`main`; if the smoke test finds a blocker, the fallback is "Switching accounts off" below.

## Secrets (owner, done: O2)

Set under GitHub → repository → Settings → Secrets and variables → Actions:

| Secret                  | What                                                                   |
| ----------------------- | ---------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN` | A personal access token (Supabase dashboard → Account → Access tokens) |
| `SUPABASE_PROJECT_REF`  | The project ref (`puitzylpkxqnvbkkubyf`)                               |
| `SUPABASE_DB_PASSWORD`  | The database password of the project                                   |

- These three are used **only** by the workflow below, never by the app.
- The service-role key and the database password never go in the app, `.env.local`, chat,
  issues or CI logs.
- The app only ever gets the project URL and the **publishable / anon** key.

## Apply the schema: workflow "Hosted Supabase migrations"

`.github/workflows/hosted-supabase.yml` applies `supabase/migrations` to the hosted project with
`supabase db push`.

- **Runs:** only from **main**, only by hand ("Run workflow"). It is never triggered by a push or
  a PR.
- **Pushes:** migrations only. It doesn't push auth settings (`supabase/config.toml` is for the
  local stack), seed data (`seed.sql` is local only) or vault secrets.
- **Secrets:** they reach the CLI through env; the job never prints them.

### Steps (owner)

1. GitHub → **Actions** → **Hosted Supabase migrations** → **Run workflow**.
2. Branch: **main**. Mode: **dry-run** (the default) → **Run workflow**.
3. Wait for a green run. Open the job **"Migrations on hosted Supabase (dry-run)"** and check
   the step **"Dry run (what would be applied)"**. On a new project it lists every file in
   `supabase/migrations`, from `20261107120000_initial_schema.sql` to the newest.
4. Run it again with mode **apply**.
5. A successful **apply** run:
   - is all green, with the job **"Migrations on hosted Supabase (apply)"**;
   - **"Apply the migrations"** reports each migration as applied, ending with "Finished
     supabase db push";
   - **"Migrations after"** lists every local migration with the same version in the
     **Remote** column, and no migration is missing on either side.
6. Running **apply** again is safe: it applies nothing new ("Remote database is up to date").

### If it fails

| Failed step                            | What it means                                                    | Fix                                                                                                                  |
| -------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| "Check that the three secrets are set" | the message names the missing secret                             | Add it (Settings → Secrets → Actions), then run again                                                                |
| "Link the hosted project"              | the access token or the project ref is wrong                     | Create a new token or check the ref                                                                                  |
| "Migrations before" or a db push step  | the database password is wrong, or the database can't be reached | Reset the database password in the dashboard, update the secret, run again                                           |
| A migration fails during apply         | nothing of that migration is kept; earlier ones are              | Send the step log to the cto. Migrations are forward-only: fix with a new migration, never by editing an applied one |

## Auth settings (set by hand in the dashboard, not by the workflow)

The **owner** sets these once under Authentication → URL configuration, and Sign in / Providers. The workflow never pushes them (no `supabase config push`), so they are never set twice or overwritten. They match the local
`supabase/config.toml` (ADR-020 §3, PD-087):

| Setting                 | Value                                                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------------- |
| Site URL                | `https://lingo-sw35.onrender.com` (O4, Render)                                                        |
| Redirect URLs           | `https://lingo-sw35.onrender.com/auth/callback` and `https://lingo-sw35.onrender.com/auth/callback?*` |
| Email provider          | on; **Confirm email: on**                                                                             |
| Minimum password length | 8                                                                                                     |
| Email templates         | the defaults                                                                                          |
| Google provider         | off (v0.6.0 is email-only, PD-091)                                                                    |
| Anonymous sign-ins      | off                                                                                                   |

PKCE is a client setting (ADR-020 §1), so it has no dashboard switch.

**Email (later):** Supabase's built-in mailer has a low hourly limit. Before a public launch,
configure a custom SMTP sender (owner; part of the v1.0.0 launch gate).

## Verify (cto or coordinator, after an apply run)

With the project URL and the **publishable** key only:

1. `GET <url>/auth/v1/health` returns 200.
2. Every table exists and is protected. `GET <url>/rest/v1/<table>?select=*` with the publishable
   key and **no** user session returns an error ("permission denied"), never rows, for
   `profiles`, `settings`, `hearts_state`, `lesson_results` and `guest_migrations`. An unknown
   table answers "Could not find the table", so the two cases are easy to tell apart.
3. `POST <url>/rest/v1/rpc/migrate_guest_to_account` without a session returns an error, never
   success. The function exists and only accepts authenticated callers.

## Render variables

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are read at **build time**
(`next.config.ts` inlines them; unset means `""`, a guest-only build with no supabase-js chunk).
So:

- set them in Render → service → **Environment**, then **Manual Deploy → Clear build cache &
  deploy** (a restart alone doesn't change the bundle);
- the URL is `https://<project-ref>.supabase.co`, no trailing slash; the key is the **anon /
  publishable** key, never the service-role or secret key;
- `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` stays **unset** (Google is v0.6.1, PD-091);
- after the deploy, the app's service worker updates on the learner's next visit; an already-open
  tab keeps the guest build until it is reloaded.

## Smoke test on production (CTO-024 AC 5, PD-087, PD-091 #3)

Run on `https://lingo-sw35.onrender.com` after the deploy above, with two **test** accounts (A, B)
on addresses the tester can read. Record PASS/FAIL per line in the v0.6.0 release PR; never paste
a password, key or token anywhere.

1. **Flag on:** a fresh guest sees "Log in" / "Sign up" (Profile, after a lesson); signing up
   sends requests to `<project-ref>.supabase.co` (DevTools → Network), not to `localhost`.
2. **Sign up A with email confirmation:** the confirmation mail arrives; its link opens
   `/auth/callback` on the Render URL (not `localhost`) and lands signed in.
3. **Guest → account:** play one lesson as a guest first, then sign up or log in: "Saving your
   progress…" shows (Tab stays on it, FIX-018), then the XP and the lesson are on the account.
4. **Offline → online:** signed in, go offline, finish a lesson; Profile reads "You're offline.
   1 result will sync…" (FIX-017); go online; within about 10 s it reads "All progress saved".
5. **Second device (no PLT-018):** on another browser or device, onboard as a guest without
   playing, then Profile → "Log in" as A: A's progress replaces the empty device (adopt rule).
6. **RLS:** log in as B on a third browser: none of A's XP, results or settings show. (Table-level
   RLS for anon was verified above; the `accounts` e2e checks A-vs-B on the local stack.)
7. **Password reset:** "Forgot password" for A: the mail arrives, its link opens
   `/auth/callback?type=recovery` on the Render URL, a new password works and the old one
   doesn't.
8. **Log out:** with one unsynced result offline, the warning reads "1 result hasn't been saved …
   it'll be lost" (FIX-017); online, log out leaves a fresh guest.
9. **No secret leaked:** on `main`, `git grep -nE "sb_secret_|eyJ[A-Za-z0-9_-]{20,}"` finds nothing
   (no secret key, no JWT-style key); the Render build log doesn't print the variables.
10. **Release notes:** "Google sign-in follows" (PD-091).

Mail from Supabase's built-in sender is rate-limited (a few per hour). If a mail doesn't arrive,
wait and retry before calling it a FAIL; a custom SMTP sender is O5, before the public launch.

## Switching accounts off (rollback)

If the smoke test finds a blocker: remove both variables in Render and **Clear build cache &
deploy**. The next build is guest-only again. Learners keep their device data (IndexedDB is the
source of truth, ADR-020); rows already pushed stay in Supabase and sync again when accounts
return. No migration is rolled back.
