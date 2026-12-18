# PM-ACC9: Release acceptance for v0.7.0 "Polish v3"
**Owner:** pm · **Date:** 2026-12-14, re-run 2026-12-16, final gate check 2026-12-18 ·
**`main`:** `956a24e` (re-run `5681a21`, first run `02d97a5`) · **Lifecycle:**
`ORCHESTRATOR.md` step 5 ("Accept") · **Decisions:** PD-092, PD-093, PD-096 … PD-103 ·
**Release branch:** `chore/release-v0.7.0` (the cto cuts it; see "Release decision")

## Scope and method
- **What is accepted here:** every row of the v0.7.0 table in `ROADMAP.md`: DES-001 …
  DES-009 (and their parts), FIX-005, DES-004-FU, GAM-017, CON-006, FIX-020, FIX-021,
  FIX-022 and FIX-023.
- **Rule (PD-093):** a DES ticket or part is **accepted** only when (1) the designer's review
  in `docs/design/tickets/DES-NNN.md` has PASS for every point and ends with "Verdict:
  merge-ready", **and** (2) the pm AC check holds: (a) gates and the named e2e specs green;
  (b) no serious or critical axe violations, keyboard use works, 44 × 44 targets; (c) no
  behaviour, XP, progress or content change beyond the spec; (d) copy matches the spec or pm
  copy; (e) brand rules; (f) the milestone success measure the ticket owns.
- **How I checked:** I read every DES ticket file to the end, then the code and tests on
  `main` for each point that decides a verdict (files named per row). I didn't run commands.
  For "gates green" I rely on the cto's merge rule (green CI before every merge) and the e2e
  runs the designer recorded in each review. No screenshots of my own; the designer's are in
  `docs/design/v3/review/`.
- **Re-run (2026-12-16):** merged since the first run: #195 (DES-005 (2) + FIX-021), #196
  (FIX-022 A), #192 (FIX-022 B), #179 (DES-006 onboarding), #194 (`PageHeader` descriptions
  never clamped), #197 and #199 (DES-009 9.20, 9.19). The FIX-022 guard test is on
  `fix/fix-022-type-scale-guard` (`2540a44`), which the cto is merging; it is **not** on
  `main` at `5681a21`. For the success measures I re-checked **every** text-entry field on
  `main`, not only the auth fields. That found the M2 gap (FIX-023). The first run had marked
  M2 accepted on the auth fields alone, which was my mistake.
- **Final gate check (2026-12-18, PD-103):** on `main` `956a24e`: #200 (FIX-022 guard), #201
  (the re-run), #203 (FIX-023 A), #204 (FIX-023 B). The designer's FIX-023 review (DES-009 rows
  F23.1–F23.9) is on PR #205 (`7d50606`), which was being merged and wasn't on `main` yet.
  The pm has no shell to read the branch, so its verdict is recorded as relayed by the
  orchestrator and checked against the token values on `main`.
- **PR numbers** are from `docs/STATUS.md`, the ticket files and the orchestrator's merge
  list. "PR not recorded" means the branch is named instead. The code was checked on `main`
  either way.
- **Verdicts:** **ACCEPTED** · **ACCEPTED (note)** · **OPEN** (not on `main` yet, or a review
  record is missing) · **NOT MET** (on `main`, but the spec or measure isn't met). A NOT MET
  becomes a `fix/` ticket.

## Summary

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | **DES-001** Research and audit | **ACCEPTED** | #151. There is no `DES-001.md`. DES-001 is the research deliverable (`docs/design/research.md`, `docs/design/audit-2026-12-06.md`), not a build ticket, so it has no checklist. |
| 2 | **DES-002** Tokens; `TextField`, `WordTile`; Lumi ember; focus ring | **ACCEPTED** | #155 (motion dependency CTO-026, #152). All 11 review rows PASS. *Re-run:* the file now ends with "Verdict: merge-ready." (recorded 2026-12-14), so the first run's note is resolved. On `main`: type, motion and contrast tokens in `tokens.css`; `TextField.tsx`, `WordTile.tsx`. |
| 3 | **FIX-005** Lumi ember on the lesson error and audio-unavailable states | **ACCEPTED** | AC 1–3 and 5 came in with #70 (CTO PASS). The AC 4 e2e fix is on `main` (`lessons-error-state.spec.ts`: `serviceWorkers: "block"`, placeholder count 0). DES-003 then redesigned that state (PD-092 #3). |
| 4 | **DES-003** Lesson flow polish | **ACCEPTED** | #163. 3.01–3.23 PASS. 3.16–3.18 re-checked after the LES-022 AC 8 fix. Verdict: merge-ready. PD-096 heading with its fallback (`WordBankTranslateExercise.tsx:21–29`); PD-097 "Streak started!" kept; count-up clamp at `results/use-count-up.ts:91`. |
| 5 | **DES-004** Learn path | **ACCEPTED** | `feature/des-004-learn-path`, merged (PR not recorded). 4.01–4.14 PASS (4.11 via DES-004-FU). Verdict: merge-ready. |
| 6 | **DES-004-FU** Learn above the path; Today popover; level-sheet Close; "More" on the eyebrow row | **ACCEPTED** | #178. Every row PASS. Verdict: merge-ready. First disc at 338 px (PD-098 #6). `TodayPopover.tsx:94` `popover.focus()`; `LearnScreen.tsx:64` `max-[239px]:static` (#186). PD-099 placement amended. |
| 7 | **GAM-017** Course name on Learn for special courses | **ACCEPTED** | #180. ACs 1–10 PASS on re-review at `0046fe5` (`SkillPathView.tsx:248` `min-w-[2ch] truncate`). Verdict: merge-ready. The verdicts per AC are recorded here. |
| 8 | **DES-005 (1)** `PageHeader`, `EmptyState` | **ACCEPTED** | #158, #161. 5.01 PASS. *Re-run:* #194 removed `PageHeader`'s two-line description clamp (designer decision 2 in the DES-005 (2) review), so intros can't hide text at 200 % zoom. `PageHeader.tsx` has no `line-clamp`. |
| 9 | **DES-005 (2)** Practice, Topics, Leagues (dev-gamification) | **ACCEPTED** | *Re-run:* #195. 5.02–5.08 PASS (designer, 2026-12-15, `e379b7d`). Verdict: merge-ready. On `main`: `PracticeScreen.tsx` uses `PageHeader`, an `EmptyState` first for a new learner, `ListGroup` / `ListRow`; `TopicsScreen.tsx:44` uses `PageHeader`; `LeaguesScreen.tsx:56` uses `PageHeader title="Leagues"`, and the Lumi card is gone. **Product calls (PD-093 (c), (d)), accepted:** the Review row is hidden until there is review history (designer decision 5); the "3 to review" / "All caught up" copy comes from the DES-005 spec, and the Leagues "when" line went with the Lumi card because the hero still says leagues arrive with accounts (decision 4). The topic bar is plain and decorative, with "0 of 3 done" as text (decision 3). 5.12 and 5.13 are complete for both lanes. |
| 10 | **DES-005 (3)** Review, `/offline`, 404, Profile title (dev-platform) | **ACCEPTED** | `feature/des-005-platform-screens`, merged (PR not recorded). 5.09–5.11 PASS (5.11 on re-review). Verdict: merge-ready. |
| 11 | **CON-006** Onboarding and auth copy (pm) | **ACCEPTED** | #174. Auth half in `src/features/auth/messages.ts`. *Re-run:* the onboarding half shipped with #179: the designer recorded 6.O1–6.O16 PASS against the CON-006 / PD-101 copy, and `german-course.spec.ts` now expects "German for everyday life" plus the "For English speakers" caption (DES-006, CTO review follow-up). |
| 12 | **DES-006** Auth: shared fields (#159) and auth screens | **ACCEPTED** | 6.F1–6.F7 and 6.A1–6.A13 PASS, Verdict: merge-ready. `AuthLayout.tsx` uses `PageHeader` + "Close"; "Forgot password?" sits under the password field. |
| 13 | **DES-006** Onboarding | **ACCEPTED (note)** | *Re-run:* #179. 6.O1–6.O16 PASS (6.O13 re-checked at `4a18f55`: the minutes caption is visible at 375 × 667). Verdict: merge-ready, on condition that the 13 px purpose-line override was reverted. **Checked on `main`:** `PURPOSE_LINE`, `descriptionClassName` and `leading-[1.375rem]` are gone from `src/`, so the purpose line is `text-body` as the designer decided. **Note (6.O8 amended by the designer):** with wide fallback fonts (DejaVu Sans on CI) "All 310 official test questions" can wrap to two lines inside a 72–96 px card; on phone fonts every line is one line. PD-101 #6 measured the 211 px column in the CI font, so this is a known edge and not a copy defect; the copy stays. DES-009 9.16 (goal-date dialog title `pr-9`) is on `main` (`GoalDateRow.tsx:226`). |
| 14 | **DES-007** `ListGroup` / `ListRow` / `Switch`; Profile | **ACCEPTED (note)** | #160. 7.01–7.09 PASS. Verdict: merge-ready. **Note:** decision (a), tab pages starting at y = 0 at 375 px, is still only below 240 px on `main` (`(tabs)/layout.tsx:23`). PD-103 moves it to v0.7.1 as a non-blocking look item (dev-platform, designer to confirm it's still wanted now that Practice and Leagues use `PageHeader`). |
| 15 | **DES-008** Additive props; adoption | **ACCEPTED** | #162, #165. 8.01–8.03 PASS. Verdict: merge-ready. |
| 16 | **DES-009** 200 % zoom reflow (9.1 … 9.20) | **ACCEPTED (note)** | First-run PRs plus, *re-run:* #197 / #199 for 9.20 and 9.19. 9.10 now has its result (PASS, recorded 2026-12-14). 9.19 PASS (`7a4d6d7`, verdict merge-ready); on `main`, `TopicsScreen.tsx:175, 182` have `max-[239px]:line-clamp-none`, the title has `hyphens-auto`, and an expanded card shows its description in full (`:183`, the designer's 375 px note). 9.20 PASS ("Result: PASS" in its section); `ListGroup.tsx:93` has `@max-[15rem]:hidden`. 9.16 closed by #179. **Note (record only):** the 9.19 / 9.20 summary table's Result column is still empty, though both sections below it say PASS. The designer should fill it in; this doesn't block. |
| 17 | **FIX-020** Profile overflow at 188 px (reflow flake) | **ACCEPTED** | #185. ACs 1–4 PASS in `FIX-020.md`. |
| 18 | **FIX-021** Practice row titles `hyphens-auto` | **ACCEPTED** | *Re-run:* shipped in #195 (`PracticeScreen.tsx:104`; unit test `PracticeScreen.test.tsx:98`). ACs 1–6 PASS in `FIX-021.md` (AC 2 with a note: CI's headless Chromium has no hyphenation dictionary). Marked done. |
| 19 | **FIX-022** Arbitrary type sizes → tokens | **ACCEPTED** | Part A #196, part B #192, guard #200. Designer: "**FIX-022 design verdict: merge-ready**" (DES-009.md, 2026-12-16, now on `main`). The guard (`type-scale-guard.test.ts`) scans all non-test `src/` files, has an empty allow-list, and finds nothing. ACs 1–7 PASS in `FIX-022.md`. |
| 20 | **FIX-023** Goal-date input and exam task textarea borders ≥ 3:1 | **ACCEPTED (note)** | *Final check:* part A #203 (`GoalDateRow.tsx:288–296`), part B #204 (`TaskExercise.tsx:14–18`), both with `TextField`'s border states; unit tests `GoalDateRow.test.tsx:203–226` and `exam-exercises.test.tsx:181–187`. Designer DES-009 F23.1–F23.9 all PASS, "FIX-023 verdict: merge-ready (part A and part B)": 3.98:1 default, 6.47:1 invalid, axe 0, no horizontal scroll at 375 × 667 or 188 × 406. **Note:** that review is on #205, which was still merging. The pm confirms the quote against `DES-009.md` once it lands; it is record-keeping, not a gate. ACs 1–7 PASS in `FIX-023.md`. Marked done. |

## Milestone success measures (ROADMAP v0.7.0)

| # | Measure | Verdict | Evidence |
|---|---|---|---|
| M1 | One page-title size per page type; no arbitrary `text-[…]` sizes on the screens DES-003 … DES-007 touch | **ACCEPTED** | *Re-run:* a search of `src/` for `text-\[[0-9.]` on `5681a21` finds **no hits** (it was 18 on `02d97a5`). Page titles: tabs, auth, onboarding steps and out-of-hearts use `text-title`; the welcome headline uses `text-display`; sub-pages (Topics, Review) and dialogs use `text-heading`, as DES-002 §1 and DES-005 `size` define. Leagues' 26 px title is gone. *Final check:* the guard test that keeps it that way is on `main` (#200). |
| M2 | Every text input border ≥ 3:1 | **ACCEPTED** | *Final check (`956a24e`):* the only `<input>` / `<textarea>` elements in non-test `src/` are in `TextField.tsx`, `GoalDateRow.tsx` (#203) and `TaskExercise.tsx` (#204). All three default to `border-border-input` (3.98:1 on white, 3.72:1 on canvas), and the goal-date field's error state is `border-danger-border-strong` (6.47:1). Designer measurement F23 matches (FIX-023). *History:* NOT MET on the 2026-12-16 re-run: the goal-date input and the task textarea used `border-border` (#e3e5ee, about 1.26:1 on white), and the goal-date error state used `danger-border` (#fca5a5). That finding became FIX-023. The first run (2026-12-14) had wrongly marked M2 accepted after checking only the auth fields. |
| M3 | Learn, new guest, 375 × 812: first node top ≤ 340 px at `scrollY` 0, three titles above the nav | **ACCEPTED** | 338 px; titles at 431 / 550 / 670 px, nav at 738 (DES-004-FU review); unchanged after GAM-017. |
| M4 | Practice empty-state CTA fully visible at 375 × 667 | **ACCEPTED** | *Re-run:* #195. Designer 5.04: "Go to Learn" at 408–466 px with no scrolling. Asserted in e2e: `practice-leagues.spec.ts:36–57` ("AC 9 / DES-005 5.03, 5.04") checks the empty state comes first and the CTA's box sits above the bottom nav at 375 × 667. |
| M5 | No serious or critical axe violations on any touched screen | **ACCEPTED** | axe runs in every e2e spec the reviews name, now including onboarding (6.O16) and the new Practice, Topics and Leagues (`practice-leagues`, `topics`; 5.12 PASS). |
| M6 | All existing e2e green | **ACCEPTED** | Green CI before every merge, through #204 (cto merge rule), including the type-scale guard (#200) and the FIX-023 unit tests. The reflow flake is fixed (FIX-020). |

## Release decision
**v0.7.0 is ready for release** (2026-12-18, `main` `956a24e`). Both PD-103 gate items are on
`main`:
1. **FIX-022 guard test**: #200, green. FIX-022 AC 5 is met, and M1 is locked.
2. **FIX-023**: #203 (part A) and #204 (part B), with designer PASS (F23.1–F23.9, verdict
   merge-ready on #205). M2 is met.

All 20 items are accepted, and all six success measures M1–M6 are met. The cto cuts `v0.7.0`
**after `v0.6.0`** (PD-092 #1: it can't be tagged before `v0.6.0`, which still waits for the
owner's PM-ACC8 live checks). The release PR has `CHANGELOG.md` 0.7.0 "Polish: clearer
lessons, more of the path on screen, a Today summary, a new welcome and setup, tidier
Practice and Profile, clearer text fields, readable at 200 % zoom".

Not blocking (record-keeping or v0.7.1, none gates the tag):
- **#205:** once it is on `main`, the pm checks the FIX-023 quote against `DES-009.md`. If
  #205 changes any verdict, this decision is re-opened.
- **#206:** the "Cover these points" label colour in the exam task (`TaskExercise.tsx:57`,
  designer follow-up). It isn't a v0.7.0 criterion and ships whenever it merges.
- **v0.7.1:** tabs `pt-0` at 375 px (item 14, PD-103) and the empty 9.19 / 9.20 Result cells
  (item 16, designer).

## Out of scope
- Dark theme, new Lumi poses, Leagues content, new exercise types, sound redesign (ROADMAP
  v0.7.0 "Out of scope").
- v0.6.0 live checks (PM-ACC8, owner).

## Review
- **2026-12-14 (first run, `main` `02d97a5`):** not ready. DES-005 (2) not built (NOT MET);
  DES-006 onboarding OPEN pending #179; M1 and M4 NOT MET; FIX-021 opened, FIX-022 planned
  (PD-102). M2 was marked accepted; this re-run corrects that.
- **2026-12-16 (re-run, `main` `5681a21`):** DES-005 (2), DES-006 onboarding, FIX-021 and
  FIX-022 (parts A and B) accepted; M1 and M4 met. M2 found NOT MET → FIX-023. Release gate:
  the guard test merge + FIX-023 (PD-103).
- **2026-12-18 (final gate check, `main` `956a24e`):** guard test (#200) and FIX-023 (#203,
  #204) accepted; FIX-022's overall designer verdict confirmed on `main`; M2 met. **v0.7.0 is
  ready for release**, to be tagged after `v0.6.0`. This file is closed. The only open item is
  the post-merge check of #205's quote.
