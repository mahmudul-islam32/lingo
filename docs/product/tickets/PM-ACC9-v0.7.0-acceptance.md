# PM-ACC9: Release acceptance for v0.7.0 "Polish v3"
**Owner:** pm · **Date:** 2026-12-14 · **`main`:** `02d97a5` · **Lifecycle:** `ORCHESTRATOR.md`
step 5 ("Accept") · **Decisions:** PD-092, PD-093, PD-096 … PD-102 · **Release branch:**
`chore/release-v0.7.0` (not cut; see "Release decision")

## Scope and method
- **What is accepted here:** every row of the v0.7.0 table in `ROADMAP.md`: DES-001 …
  DES-009 (and their parts), FIX-005, DES-004-FU, GAM-017, CON-006, and FIX-020, which the cto
  added to the milestone on 2026-12-12.
- **Rule (PD-093):** a DES ticket or part is **accepted** only when (1) the designer's review
  in `docs/design/tickets/DES-NNN.md` has PASS for every point and ends with "Verdict:
  merge-ready", **and** (2) the pm AC check holds: (a) gates and the named e2e specs green;
  (b) no serious or critical axe violations, keyboard use works, 44 × 44 targets; (c) no
  behaviour, XP, progress or content change beyond the spec; (d) copy matches the spec or pm
  copy; (e) brand rules; (f) the milestone success measure the ticket owns.
- **How I checked:** I read every DES ticket file to the end, then the code and tests on
  `main` for each point that decides a verdict (files named per row). I didn't run commands.
  For "gates green" I rely on the cto's merge rule (green CI before every merge, STATUS
  2026-12-13) and the e2e runs the designer recorded in each review. No screenshots of my own.
  The designer's are in `docs/design/v3/review/`.
- **PR numbers** are from `docs/STATUS.md` and the ticket files. Where STATUS doesn't name the
  PR for a branch, the row says "PR not recorded" and gives the branch. The code was checked on
  `main` either way.
- **Verdicts:** **ACCEPTED** · **ACCEPTED (note)** · **OPEN** (not on `main` yet, or a review
  record is missing) · **NOT MET** (on `main`, or due on `main`, but the spec or measure isn't
  met). A NOT MET becomes a `fix/` ticket or stays an open roadmap row.

## Summary

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | **DES-001** Research and audit | **ACCEPTED** | #151. There is no `docs/design/tickets/DES-001.md`. DES-001 is the research deliverable (`docs/design/research.md`, `docs/design/audit-2026-12-06.md`, 36 screenshots), not a build ticket, so it has no checklist or verdict line. It produced DES-002 … DES-007. |
| 2 | **DES-002** Type scale, motion and contrast tokens; `TextField`, `WordTile`; Lumi ember; focus ring | **ACCEPTED (note)** | #155 (motion dependency CTO-026, #152). All 11 review rows PASS. **Note:** the file has no closing "Verdict: merge-ready" line (it ends with "Follow-ups"). The designer should add one for the record. This doesn't block, because every point is PASS and the cto merged it. On `main`: `tokens.css` has `--text-display` … `--text-stat`, `--color-border-input: #7a7f92`, `--color-danger-border-strong: #b91c1c`, `--animate-sheet-up`, `--duration-celebrate` and the reduced-motion block. `src/components/ui/TextField.tsx` and `WordTile.tsx` exist. Follow-up 1 was done in DES-006 (auth fields) and follow-up 2 in DES-003 (`player/focus-modality.ts`). |
| 3 | **FIX-005** Lumi ember on the lesson error and audio-unavailable states | **ACCEPTED** | AC 1–3 and 5 came in with #70 (CTO PASS). The AC 4 e2e fix is on `main`: `tests/e2e/lessons-error-state.spec.ts` has `serviceWorkers: "block"` and asserts `lumi-ember-placeholder` count 0. AC 2's "copy and Skip unchanged" held for FIX-005 only. DES-003 then redesigned that state, as PD-092 #3 planned. |
| 4 | **DES-003** Lesson flow polish | **ACCEPTED** | #163. 3.01–3.23 PASS. Re-review of 3.16–3.18 after the CTO's LES-022 AC 8 fix: PASS. Verdict: merge-ready. Copy: PD-096: "Write this in <language>", falling back to "Translate this sentence" (`WordBankTranslateExercise.tsx:21–29`). PD-097: "Streak started!" kept. The designer's count-up clamp is on `main` (`results/use-count-up.ts:91`, `Math.min(target, …)`), so the XP number never shows more than was earned (check c). |
| 5 | **DES-004** Learn path | **ACCEPTED** | `feature/des-004-learn-path`, merged; PR not recorded. 4.01–4.14 PASS: 4.01 on re-review at `fd3a4c0`, 4.11 through DES-004-FU. Verdict: merge-ready. The accessible names from decisions 3 and 4 are accepted (axe forces the level-chip wording; the popover says "Completed" until per-lesson XP is on the path). |
| 6 | **DES-004-FU** (1) Learn page above the path; (2) Today button + popover, level-sheet Close, "More" on the eyebrow row | **ACCEPTED** | #178. Every row PASS: 4.11, FU-1, FU-2 button and popover, FU-3, PD-099, the rule-to-shadow change, the course chip, and DES-009 9.8. Verdict: merge-ready. Measured: first disc top **338 px** at `scrollY` 0, three titles above the nav (PD-098 #6). Popover review note 1 is on `main` (`TodayPopover.tsx:94`, `popover.focus()`). Note 2 is on `main` too (`LearnScreen.tsx:64`, `max-[239px]:static`, via #186). PD-099 placement amended (bottom "Close", `CLOSE_TEXT`). PLT-024 AC 9, PLT-027 AC 10, GAM-009 AC 8 and GAM-006 are read as amended by PD-098 #5. |
| 7 | **GAM-017** Course name on Learn for special courses | **ACCEPTED** | #180. Designer re-review at `0046fe5`: ACs 1–10 PASS (AC 5 fixed: `SkillPathView.tsx:248` `min-w-[2ch] truncate`, unit test at `SkillPathView.test.tsx:972`). Level descriptions moved into the level sheet; the two axe-forced deviations and telc's first disc at 366 px are accepted by the designer's rule (the ≤ 340 px measure applies to `en-de`; PD-100 #5 is unchanged). Verdict: merge-ready. The verdicts per AC are recorded here, not in `GAM-017.md`. |
| 8 | **DES-005 (1)** Shared `PageHeader`, `EmptyState` | **ACCEPTED** | #158, #161. 5.01 PASS. `PageHeader.tsx` and `EmptyState.tsx` exist and are exported. |
| 9 | **DES-005 (2)** Adoption in Practice, Topics, Leagues (dev-gamification) | **NOT MET** | **Not built.** Rows 5.02–5.08 have no designer result, and the code on `main` is still the pre-DES-005 layout: **Practice** (`PracticeScreen.tsx`) has its own `<h1 className="… text-[1.75rem] …">` header, the hearts in a `danger-tint` chip, a local `Card` empty state with Lumi `idle`, the "Unit n · Lesson n" meta line (`practiceLessonMeta`) and no `ListGroup`. For a new learner it renders `ReviewCard` and `TopicsCard` **before** the empty state, so 5.03 (EmptyState first, Review hidden) is not met. **Topics** (`TopicsScreen.tsx`) has its own soft Back pill and `text-[1.75rem]` h1, not `PageHeader`. **Leagues** (`LeaguesScreen.tsx`) has a `text-[1.625rem]` h1 inside the hero card and still has the Lumi message card. `StatTile tone="gold"` is there. The roadmap row has said **open** since 2026-12-06. The DES-009 12-12 audit line "Leagues … match their reviewed specs" can't refer to DES-005, which has no Leagues review. Stays an open v0.7.0 row; see "Release decision". |
| 10 | **DES-005 (3)** Review, `/offline`, 404, Profile title (dev-platform) | **ACCEPTED** | `feature/des-005-platform-screens`, merged; PR not recorded. 5.09, 5.10, 5.11 (re-review) and the dev-platform parts of 5.12 and 5.13 PASS. Verdict: merge-ready. The dev-gamification halves of 5.12 and 5.13 follow item 9. |
| 11 | **CON-006** Onboarding and auth copy (pm) | **ACCEPTED (note)** | #174. The auth half is checked on `main`: `src/features/auth/messages.ts` has "Forgot password?", "Close", "Show password confirmation" (CON-006 §5, PD-101 #1, #3, #4). The onboarding half (welcome subline, "For English speakers", purpose lines incl. "German for everyday life" per PD-101 #6, bubbles, "Setup progress", minutes captions) ships with #179 and is re-checked in item 13. |
| 12 | **DES-006** Auth: shared fields (#159) and auth screens | **ACCEPTED** | #159: 6.F1–6.F7 PASS. Auth screens (`feature/des-006-auth-screens`, PR not recorded): 6.A1–6.A13 PASS. Both have Verdict: merge-ready. On `main`: `AuthLayout.tsx` uses `PageHeader` + a "Close" `IconButton`; `EmailAuthForm.tsx` puts "Forgot password?" directly under the password field. |
| 13 | **DES-006** Onboarding (#179) | **OPEN** | Pending #179 (being fixed now). The designer's 12-12 audit calls `feature/des-006-onboarding` reviewed and merge-ready, but the checklist rows 6.O1–6.O16 in `DES-006.md` have no results yet. Onboarding on `main` still uses `text-[2.25rem]` / `text-[1.875rem]` (`StepLayout.tsx:72–73`) and `text-[1.75rem]` (`Welcome.tsx:63`). **Re-check after the merge:** 6.O1–6.O16 PASS recorded by the designer; the CON-006 / PD-101 strings on screen; the minutes captions from PD-092 #4; "German for everyday life" on one line at 375 px (6.O8); `onboarding`, `reflow`, `guest-mode`, `accounts-flag` e2e green; DES-009 9.16 (goal-date dialog title `pr-9`) closes with it. |
| 14 | **DES-007** (1) `ListGroup` / `ListRow` / `Switch`; (2) Profile | **ACCEPTED (note)** | #160. 7.01–7.09 PASS. Verdict: merge-ready. **Note:** decision (a), tab pages starting at y = 0, is on `main` only below 240 px (`(tabs)/layout.tsx:23`, `max-[239px]:pt-0`). At 375 px the tabs keep 24 px top padding. The designer tied the full change to DES-005 rows 5.02–5.08, so it follows item 9. It doesn't block DES-007. |
| 15 | **DES-008** (1) Additive `ListRow` / `EmptyState` props; (2) adoption | **ACCEPTED** | #162, #165. 8.01–8.03 PASS. Verdict: merge-ready. On `main`: `SettingsRow.tsx` wraps `ListRow` with `titleAs="h3"`; `ReviewScreen.tsx:155–165` uses `headingRef`. |
| 16 | **DES-009** 200 % zoom reflow (9.1 … 9.18) | **ACCEPTED (note)** | Branches `fix/des-009-zoom-reflow` + `feature/des-009-listrow-reflow` (PR not recorded), then #183 (9.12), #184 (9.13), #186 (static top bar), #187 (9.14, 9.15), #189 (9.17, 9.18). Every review block has Verdict: merge-ready. Rows 9.1–9.8, 9.12–9.15, 9.17 and 9.18 PASS; 9.9 and 9.11 are "Done" as the designer's own fixes, and 9.12's PASS re-checks 9.9 on the real level sheet. **Notes:** (1) **9.10** (`PageHeader` `py-1.5`) has an empty Result cell. The code and test are on `main` (`PageHeader.tsx:85`, `PageHeader.test.tsx:82–85`), so the designer only has to record the result. (2) **9.16** closes with #179 (item 13). (3) The "Goodbye" hyphen note on #189 becomes **FIX-021** (item 18). |
| 17 | **FIX-020** 2 px Profile overflow at 188 px (reflow flake) | **ACCEPTED** | #185. ACs 1–4 PASS in `docs/product/tickets/FIX-020.md`, marked done. Designer PASS in DES-009. `ProfileStats.tsx` has `max-[239px]:grid-cols-1`, and `reflow.spec.ts` checks the loaded stats. |
| 18 | **FIX-021** Practice row titles `hyphens-auto` (new) | **OPEN** | New ticket, dev-gamification, P2: `docs/product/tickets/FIX-021.md`. It doesn't block the release on its own (PD-102). |

## Milestone success measures (ROADMAP v0.7.0)

| # | Measure | Verdict | Evidence |
|---|---|---|---|
| M1 | One page-title size per page type; no arbitrary `text-[…]` sizes left on the screens DES-003 … DES-007 touch | **NOT MET** | Arbitrary sizes left on `main` (outside tests): **Practice** `PracticeScreen.tsx:48` (`text-[1.75rem]` h1), `:120` (`text-[1.0625rem]` row title); **Topics** `TopicsScreen.tsx:59`; **Leagues** `LeaguesScreen.tsx:57` (`text-[1.625rem]`, a sixth title size). These three go with item 9. **Onboarding** `StepLayout.tsx:72–73`, `Welcome.tsx:63` go with item 13. **Lesson flow**, which DES-003 touched: `FeedbackPanel.tsx:156`, `PlayerError.tsx:42`, `OutOfHeartsScreen.tsx:26, 69, 75`, `ExplainExercise.tsx:32`, and the exam exercise headings `ChoiceExercise.tsx:55`, `ListeningExercise.tsx:110`, `TaskExercise.tsx:42`. DES-003 left the exam types unchanged on purpose, but their values equal tokens (`1.375rem` = `heading`, `1.0625rem` = `body-lg`, `1.75rem` = `title`). **Auth** `AccountSwitchResult.tsx:12`. The non-Practice / Topics / Leagues / onboarding leftovers get **FIX-022** (planned: swap to the equal tokens, no visual change; dev-gamification for the lesson files, dev-platform for `AccountSwitchResult`). |
| M2 | Every text input border ≥ 3:1 | **ACCEPTED** | `--color-border-input` #7a7f92: 3.98:1 on white, 3.72:1 on canvas (`tokens.test.ts`, DES-002 row 3). Auth inputs use the shared `TextField` (6.F1, 6.F2). |
| M3 | Learn, new guest, 375 × 812: first node top ≤ 340 px at `scrollY` 0, three titles above the nav | **ACCEPTED** | 338 px, with titles at 431 / 550 / 670 px and the nav at 738 (DES-004-FU review). 338 px is unchanged after GAM-017 (AC 6). |
| M4 | Practice empty-state CTA fully visible at 375 × 667 | **NOT MET** | The new-learner Practice order is not built (item 9, 5.03 / 5.04). On `main` the empty state comes after the Review and Topics cards, and `practice-leagues.spec.ts` AC 9 checks only that "Go to Learn" exists and its `href`, not that it's in view. |
| M5 | No serious or critical axe violations on any touched screen | **ACCEPTED (note)** | axe runs in every e2e spec the reviews name (lesson, Learn, Today, level sheet, Profile, Review, offline, 404, auth, reflow). Onboarding is re-checked with #179. Practice, Topics and Leagues pass axe in their current (old) layout (`practice-leagues`, `topics`) and get re-checked with item 9. |
| M6 | All existing e2e green | **ACCEPTED (note)** | Green CI before every merge (STATUS 2026-12-13). The one intermittent failure, the reflow Profile flake, is fixed by FIX-020 (#185). |

## Release decision
**v0.7.0 is not ready for release.** Three things are left (PD-102):
1. **#179 DES-006 onboarding** merges with the designer's 6.O1–6.O16 PASS, and the pm
   re-checks item 13 (copy, 6.O8 fit, e2e).
2. **DES-005 (2)** (Practice, Topics, Leagues, dev-gamification) is built and the designer
   marks 5.02–5.08 PASS. This also closes M1's Practice / Topics / Leagues part, M4, the
   375 px half of DES-007 decision (a) (dev-platform, `(tabs)/layout.tsx` `pt-0`, after
   5.02–5.08), and the dev-gamification halves of 5.12 and 5.13.
3. **FIX-022** (planned): the remaining arbitrary type sizes, swapped to the tokens with the
   same values.

Not blocking: FIX-021 (it ships in v0.7.0 if merged before the release PR; otherwise v0.7.1),
the missing DES-002 verdict line and the empty DES-009 9.10 result cell (designer record-
keeping). Once items 1–3 are done, the pm closes this file and the cto cuts `v0.7.0` after
`v0.6.0` (PD-092 #1), with `CHANGELOG.md` 0.7.0 "Polish: clearer lessons, more of the path on
screen, a Today summary, grouped Profile settings, readable at 200 % zoom".

## Out of scope
- Dark theme, new Lumi poses, Leagues content, new exercise types, sound redesign (ROADMAP
  v0.7.0 "Out of scope").
- v0.6.0 live checks (PM-ACC8, owner).

## Review
_(pm updates the verdicts above as items 9, 13, FIX-021 and FIX-022 land)_
