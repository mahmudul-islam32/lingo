# Polyglow public launch checklist (v1.0.0)

**Owner:** pm · **Created:** 2026-12-19 (PM-018, PD-104) · **Status:** not started. The public
URL isn't scheduled.

The public URL goes live only when every **gate** row is **done**. "Owner" rows need the owner;
agents can't do them, and they are relayed through `docs/STATUS.md` → "Waiting on owner". The
pm updates the Status column at every milestone acceptance.

| # | Gate | Owner | Depends on / ticket | Status |
|---|---|---|---|---|
| L-1 | v0.6.0 accounts accepted live (PM-ACC8) and `v0.6.0` tagged | owner checks, then cto | PM-ACC8 | waiting on owner |
| L-2 | Domain and trademark check for "Polyglow" done; the public URL chosen | owner | marketing A1 | waiting on owner |
| L-3 | Exam-prep courses hidden for the public build: `NEXT_PUBLIC_HIDDEN_COURSES=telc-b1-en-de,einbuergerung-en-de`, unless the owner cleared A7 (licence) **and** A8 (names) for a course in `OWNER-NOTES.md` | cto sets the variable with the owner | PLT-030 (build), PD-084 | ticket ready |
| L-4 | Impressum and privacy policy published in the app (with the analytics and account-data statements) | owner (legal text), dev-platform (pages) | PLT-020 (blocked on owner text), CTO-030 statements | blocked (owner) |
| L-5 | Learners can delete their account and its server data | dev-platform + cto | PLT-032 (blocked: hosted migration, PLT-020) | blocked (hosted, owner) |
| L-6 | Lighthouse on the live URL: Performance ≥ 90 mobile, Accessibility ≥ 95, PWA installable | owner runs it, or cto if the URL can be reached | CTO-029, PLT-022, PLT-021 | not started |
| L-7 | Native-speaker review of German A1 + A2 done and fixes merged (PD-038) | owner (reviewer), pm (fixes) | CON-DE-NR | waiting on owner |
| L-8 | Feedback inbox exists and is linked from Profile | owner (inbox), dev-platform (link) | marketing A4 | waiting on owner |
| L-9 | Custom email sender for sign-up and reset emails (the built-in sender's hourly limit is too low) | owner | O5 (PD-087) | waiting on owner |
| L-10 | Supabase project on a plan that doesn't pause when idle | owner | hosted project | waiting on owner |
| L-11 | v1.0.0 wave 1 and 2 accepted: PLT-021, PLT-022, PLT-023, PLT-030, PLT-033, CTO-028, CTO-029, CON-003 and its `fix/` tickets | team | ROADMAP v1.0.0 | in progress |
| L-12 | Analytics with consent live, or the owner accepts launching without metrics (then PRD §5 can't be measured) | owner decides; dev-platform builds PLT-019 | CTO-030, PLT-019 (blocked) | open decision |

**Not launch gates** (they improve the product but don't block a public URL): recorded German
audio (TTS licence, PRD Q7; the speech fallback PD-034 covers listening), shareable streak card
and public topic landing pages (they *need* the public URL), speak exercises (Phase 2, PD-104),
B1 content (v1.1.0, PD-063).
