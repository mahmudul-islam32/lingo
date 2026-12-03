# Hosted Supabase runbook (CTO-024, ADR-020)

This covers the hosted project for v0.6.0 accounts: how its schema is applied, which settings are
set by hand, and how to check it. The local harness is in [local-supabase.md](local-supabase.md).
The app stays guest-only, with no requests to Supabase, until the two public variables are set in
the production build (ADR-020 §1). **Do not set them before PM-ACC8 accepts v0.6.0.**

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

## Render: no Supabase variables until v0.6.0

**`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED`
must not be set on Render** (or any build environment of the live app) until the v0.6.0 release
switches accounts on (PD-087, PD-089). They are read at **build time**. Setting them makes the next
build show sign-up and log-in to every learner before FIX-017, FIX-018 and PM-ACC8. Without them
the build is guest-only and makes no request to Supabase (ADR-020 §1).

## Switching accounts on (later, after PM-ACC8)

1. Check that the Site URL and the redirect URLs above are set.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Render's environment
   and rebuild. That release is v0.6.0, after FIX-017 and FIX-018 (PD-091).
3. Smoke test on production (PD-087):
   - sign up, then confirm the email;
   - log in on a second device and see the same progress;
   - reset the password;
   - log out.
