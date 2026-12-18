# Changelog

All notable changes to Polyglow are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

**How the first two releases were tagged (ADR-007).** v0.1.0 and v0.2.0 were accepted
on the same day, after `main` already held all of v0.2.0 and part of v0.3.0. So
`v0.1.0` is tagged on the PLT-005 merge commit `407e4a1` (#42), the first commit on
`main` that contains every v0.1.0 ticket, and `v0.2.0` is tagged on the release merge
commit. Each section below lists the tickets of its milestone. Groundwork for later
milestones that was already on `main` at tag time (for example the lesson player in the
`v0.1.0` tag) is not reachable from the app's screens in that release and is listed in
the release where it becomes user-facing.

## [Unreleased]

## [0.7.0] - TBD (cut after v0.6.0, PD-092 #1)

Polish v3: every main screen gets one type scale, accessible controls and a cleaner layout.
Lessons, the Learn path, Practice, Topics, Leagues, onboarding, log in and Profile are
redesigned, every text field has a clearly visible border, and the app reflows at 200 % zoom.
Progress, XP and content are unchanged.

### Added

- One type scale and motion tokens for the whole app, and a shared text field whose border is
  clearly visible (at least 3:1) [DES-002] (#155)
- Shared page header, empty state, grouped list rows and switch, used across the app
  [DES-005] (#158) [DES-007] (#160) [DES-008] (#162, #165)
- Learn shows the course name on the telc B1 and Einbürgerungstest courses [GAM-017] (#180)
- A check in the test suite that fails on any font size outside the type scale [FIX-022] (#200)

### Changed

- Lessons: exercise labels say what to do ("Write this in German"), the audio-unavailable
  state has Skip in the footer, matched tiles and word tiles look the same everywhere, the
  feedback sheet and results screen are calmer, and the results fit without scrolling
  [DES-003] (#163, #169, #170)
- Learn: quieter path nodes with one title each, a level chip and a "Today" popover (streak,
  daily goal, goal plan) in the top bar, a stronger zig-zag, and the next lesson above the fold
  [DES-004] (#171, #178)
- Practice, Topics and Leagues use the new page header, list rows and empty states; new
  learners see the action first [DES-005] (#195, #194)
- Review, offline and "page not found" use the new header and empty state [DES-005] (#161)
- Onboarding: a welcome hero, a step progress bar, course badges and purpose lines, and goal
  minutes [DES-006] (#179) [CON-006] (#174)
- Log in and sign up: a close button, a "Show password" eye button, "Forgot password?" under
  the field, shared text fields [DES-006] (#159, #175)
- Profile: a visible title, one grouped settings list with a switch for sound effects, and an
  honest weekly XP chart [DES-007] (#160)

### Fixed

- Every screen reflows at 200 % zoom without sideways scrolling: list rows, bottom navigation,
  option cards, dialogs, page headers, the level sheet, Profile, Practice and Topics
  [DES-009] (#166, #172, #176, #177, #183, #184, #186, #187, #189, #197, #199) [FIX-020] (#185)
  [FIX-021] (#195)
- Remaining fixed font sizes use the type scale [FIX-022] (#192, #196)
- The goal-date field and the exam writing box have clearly visible borders [FIX-023] (#203,
  #204, #206)

### Internal

- Motion library with a LazyMotion-only import guard [CTO-026] (#152)
- CI retries the local Supabase start once after a port clash [CTO-027] (#188)
- Release acceptance PM-ACC9 and decisions PD-092, PD-096 to PD-103 [PM-016] (#164) [PM-017]
  (#168) [PM-ACC9] (#190, #201, #207)

## [0.5.6] - 2026-12-03

Life in Germany topics: Practice has a new card with 7 everyday situations, each listing the
A1 and A2 lessons that practise it. This build also contains accounts and sync for v0.6.0,
merged but switched off: nothing about them is visible or sent anywhere yet.

### Added

- "Life in Germany" on Practice: 7 topics (registering your address, at the doctor's, at the
  supermarket, bus and train, your flat, work, letters and forms), each listing its A1 and A2
  lessons with the same Done / Up next / Open / Locked state as the path. Topics never unlock
  a lesson early or change XP, and work offline [CTO-023] (#132) [CON-005] (#141) [GAM-016]
  (#142)
- Release acceptance for v0.5.6 and v0.6.0 part A, with the decisions on releasing accounts
  dark and the topics card name (PD-088 to PD-091) [PM-014] (#130) [PM-ACC7] (#143)

### Internal

- Accounts and sync, switched off in this build: email sign-up, log-in and password reset, the
  "Save your progress" prompt and guest-to-account migration, push and pull sync with a second
  device, log-out, and the Profile account card. They switch on with v0.6.0; without the
  Supabase build variables the app shows none of it and makes no request to Supabase, and the
  Supabase library isn't downloaded or cached [CTO-025] (#131) [PLT-010] (#134) [PLT-013]
  (#135) [PLT-014] (#136) [PLT-015] (#137) [PLT-017] (#138) [PLT-012] (#139) [PLT-016] (#140)
- Logging in on a second device merges settings instead of replacing them: goal dates are kept
  per course and the start level is never lost (ADR-020) [CTO-025] (#131)
- The deprecated single goal-plan setting can no longer be written [CTO-021] (#126)
- Formatting is checked in CI; marketing docs are left to their owner [CTO-022] (#128)
- Team status for the 2026-11-27 run (#129)

### Fixed

- The review error screen's button says "Back", since it goes to Practice [FIX-015] (#127)
- Accessibility checks in the e2e suite wait for entrance animations, ending a flaky
  color-contrast failure [FIX-016] (#133)
- The topics e2e fails, instead of skipping, if the topics data is missing [FIX-019] (#144)

## [0.5.5] - 2026-11-27

Smart review: the exercises you got wrong, or haven't seen for a while, come back in short
review sessions from the Practice tab. Review is free, works at 0 hearts and earns XP like a
lesson. Goal dates now belong to each course, so a plan for German no longer changes the
numbers of telc B1.

### Added

- Smart review: every finished session stores how each exercise went; a "Review" card on
  Practice offers the exercises that are due, and `/review` plays up to 10 of them with the
  practice hearts rules. Review results count for XP, streak and daily goal but never
  complete a lesson [CTO-019] (#115) [LES-023] (#116) [GAM-015] (#119) [PLT-029] (#120)
- A goal date per course: Profile, Learn and the results row show the plan of the course
  you are on; switching courses keeps each course's plan; plans saved by v0.5.4 move to
  the course they were made for [CTO-018] (#114) [GAM-014] (#117) [PLT-028] (#118)
- Marketing: positioning and launch kit refreshed for v0.5.4, with Smart review drafts
  marked as not yet released (nothing published) [MKT-002] (#122)
- Release acceptance for v0.5.5: every ticket accepted; the review error label follows as
  FIX-015 and the removal of the old goal-plan patch field as CTO-021 (PD-083, PD-084)
  [PM-013] (#124)

### Changed

- Exercise ids are documented and tested as unique across all courses, which smart review
  relies on [CTO-020] (#123)
- Team status for the 2026-11-26 run (#121)

## [0.5.4] - 2026-11-26

Goal date: a learner can pick a level and a date ("A2 by 25 March"), and Polyglow shows
how many lessons are left, whether the daily goal covers them, and a one-tap way to raise
it. This release also carries the owner's exam-prep work: the telc B1 Exam Prep and
Einbürgerungstest courses with a course switch in Profile, sound effects, and system
fonts.

### Added

- Goal date: a "Goal date" setting in Profile (level and date), a goal card on Learn with
  "Use X XP a day", and a goal row on the results screen. The plan is computed on the
  device from saved results. Courses without levels (Einbürgerungstest) show no goal on
  Learn, in Profile or on results [CTO-017] (#101) [GAM-013] (#102) [PLT-027] (#103)
  [LES-022] (#108) [FIX-014] (#112)
- telc B1 Exam Prep and Einbürgerungstest courses, exam-prep exercise types (exam
  questions, teaching cards) and a course switch in Profile [TELC-001] (#104)
- telc course levels A1, A2 and B1 with start-level switching [TELC-003] (#104)
- Niedersachsen state questions and pictures for picture questions [TELC-004] [TELC-005]
  (#106)
- Sound effects for correct, wrong and lesson complete, with an on/off setting in Profile
  [LES-012] (#105)
- Marketing: market research, personas, positioning, pricing proposal, launch plan and a
  draft launch kit (nothing published) [MKT-001] (#99)
- Product decisions on the marketing proposals (PD-071) and the pricing position: free
  with no ads through v1.0.0, charging is the owner's decision (PD-072); v0.5.4 tickets
  [PM-010] (#100)
- Release acceptance for v0.5.4: every ticket accepted. CTO-017, GAM-013 and LES-022 on
  first review; PLT-027 through FIX-014, after it was rejected on AC 10 (PD-077). The goal
  plan becomes per course in v0.5.5, before the v0.6.0 settings sync (PD-078, CTO-018)
  [PM-011] (#111) [PM-012] (#113)

### Changed

- System font stacks (SF Pro, Segoe UI, Roboto) instead of downloaded fonts [TELC-002]
  (#104)
- Team process: a revert guard before every squash-merge [CHORE-005] (#35) and a
  marketing and growth agent [CHORE-006] (#98)

### Fixed

- The Profile sound toggle's accessible name contains its visible text (axe
  label-content-name-mismatch) [FIX-012] (#107)
- PWA e2e specs get a longer timeout for the larger service-worker precache [FIX-013]
  (#109)
- Results fit 375 × 667 with the goal row on wider system fonts [LES-022] (#108)
- Learn no longer shows a "Set a goal date" link that opens nothing on courses without
  levels, and Profile drops a stale `?edit=goal-date` [FIX-014] (#112)

## [0.5.3] - 2026-11-20

Redesign: every screen follows the owner's new visual design (PD-066). Polyglow and Lumi
stay; the look is new: a light theme, Bricolage Grotesque and DM Sans, an indigo and coral
palette with gold XP, and "3D" cards and buttons. The bottom navigation has four tabs:
Learn, Practice, Leagues and Profile. Behaviour is unchanged.

### Added

- Practice tab: a list of the lessons you have finished, to replay for free; correct
  answers earn hearts [GAM-012] (#88) [PLT-026] (#90)
- Leagues tab with an honest "Leagues arrive with accounts" state and your own XP this
  week, without invented names or ranks [GAM-012] (#88) [PLT-026] (#90)
- Profile: real stats (day streak, total XP, lessons done, start level), an "XP this
  week" chart with the daily-goal line, and a Daily goal setting [PLT-026] (#90)
- Design references in `docs/design/v2` and ADR-014 [CTO-016] (#87); product decision
  PD-066 and the v0.5.3 tickets [PM-009] (#86)

### Changed

- Design system v2: light theme only (dark mode dropped for now), new colour, radius and
  3D shadow tokens, self-hosted Bricolage Grotesque and DM Sans, restyled shared
  components and new Chip, StatTile, OptionCard and NavTab [CTO-016] (#87)
- Learn path: course chip, streak, XP and hearts top bar, indigo unit banners and big
  round path nodes [GAM-012] (#88)
- Onboarding, app shell, offline and error screens, app icons and manifest colours
  [PLT-026] (#90)
- Lesson player, exercises, feedback sheets, tip card, out-of-hearts screen and results
  [LES-021] (#91)

### Fixed

- Practice screen test no longer depends on the day it runs [FIX-008] (#89)
- The level header is no longer left under the top bar after Learn scrolls to the next
  lesson [FIX-009] (#92)
- Results show "Streak started!" once, the daily-goal bar is gold, and a stalled audio
  clip falls back to speech after 3 s [FIX-010] (#93)
- e2e: lesson helpers wait for a listen exercise's audio to settle before answering
  (#91)

### Documentation

- Design v2 reference README mapping each screen to its ticket [FIX-011] (#96); v0.5.3
  acceptance and PD-067 … PD-070 [PM-ACC4] (#95)

## [0.5.2] - 2026-11-19

Choose where to start and earn hearts back: a guest can start the German course at A1 or
A2, and every correct answer gives back a heart, so running out of hearts no longer stops
practice. This release also ships the fill-the-gap (cloze) exercise.

**Why 0.5.1 has no release of its own.** Milestone v0.5.1 (the cloze exercise contract and
component, CTO-009 and LES-015) was merged on `main` but not released separately. It ships
in 0.5.2 together with the start-level and earn-hearts work.

### Added

- Cloze (fill-the-gap) exercise contract and component, milestone v0.5.1
  [CTO-009] (#71) [LES-015] (#72)
- Choosing a starting level (A1 Beginner or A2 Elementary) in onboarding, in Profile and
  with "Start here" on a locked level of the path [CTO-015] (#80) [GAM-011] (#81)
  [PLT-025] (#82)
- Hearts earned by correct answers (up to 5), and free practice of finished lessons that
  never costs hearts [LES-020] (#83)
- German B1 product plan and B1 tech plan with ADR stubs [CON-DE-B1-PLAN] (#73)
  [CTO-010] (#77)

### Fixed

- Lumi shows the ember state on lesson error and audio-unavailable screens [FIX-005] (#70)
- Stable path e2e test and one hearts warning per failed read [FIX-006] (#76)
- Offline banner accessibility check waits for the banner to settle [FIX-007] (#78)

## [0.5.0] - 2026-11-16

German A1 and A2 in one release: a guest picks German at onboarding, works through the
skill path from A1 Unit 1 to the A2 checkpoint (130 original lessons), and keeps XP,
streak, daily goal and hearts on the device. Existing Spanish guests keep their course.

**Why v0.3.0 to v0.3.3 have no tags of their own (PD-054, same approach as ADR-007).**
The milestones v0.3.0 (Gamification loop), v0.3.1 to v0.3.3 (German A1) and v0.5.0
(German A2) were accepted one after another, but the last fixes for v0.3.x (LES-014, #55
and FIX-003, #67) were merged after the A2 units (#60 to #63). No commit on `main` holds
the v0.3.x milestones without A2, so they ship together as v0.5.0 from one release commit.
The blocks below list the tickets of each milestone. Version `0.4.0` is not used; the
accounts and sync milestone is renumbered v0.6.0.

### Added: v0.3.0, Gamification loop

- User progress from saved results: total XP, today's XP and local "today"
  (`computeUserProgress`, `useUserProgress`) [GAM-003] (#32, #41)
- Path rules and skill path screen: node states, unlock in order, 0-hearts gate
  [GAM-008] (#32, #34)
- Streak status and `useStreak` hook [GAM-004] (#41)
- Daily goal progress ring [GAM-006] (#41)
- Hearts state, lose-hearts mutation and hearts meter [GAM-005] (#38)
- Top bar with streak, total XP and hearts; Lumi glows or dims with the streak
  [GAM-007] [GAM-009] (#43)
- Streak and daily-goal rows with a celebration on the results screen [LES-010] (#44)
- Hearts in the lesson player and an "out of hearts" screen [LES-009] (#45)
- Learn shows the skill path, top bar, streak and daily goal; locked lessons can't be
  opened by URL [PLT-009] (#49)

### Added: v0.3.1 to v0.3.3, German A1

- German course support: CEFR level layer, course registry with `en-de` as the default,
  German answer normalisation and speech locale [CTO-008] (#52)
- German in onboarding and Learn: German is the only course offered and is preselected;
  Learn shows "German · A1"; Spanish guests keep Spanish [PLT-024] (#56)
- Skill path with CEFR levels: collapsible level headers, unit headers, lessons numbered
  within their unit, "Coming soon" levels [GAM-010] (#57)
- German in the lesson player: de-DE speech fallback, tiles in their authored case, long
  compounds wrap at 375 px [LES-014] (#55)
- German A1: 12 units and 60 original lessons, including the A1 checkpoint
  [CON-DE-A1-01..12] (#53)
- German A1 QA pass: cross-unit consistency, word-order alternatives and more natural
  sentences (course version 5) [CON-DE-A1-QA] (#54)

### Added: v0.5.0, German A2

- German A2: 14 units and 70 original lessons, including the A2 checkpoint
  [CON-DE-A2-01..14] (#60, #61, #62, #63)
- German A2 QA pass: answer fairness, grammar coverage and appendices (course version 16)
  [CON-DE-A2-QA] (#64)
- Lessons open on a tip card with a "Start" button [LES-013] (#58)

### Fixed

- Skill path node names contain their visible text and keep the Tab order (WCAG 2.5.3)
  [FIX-002] (#50)
- A failed hearts read counts as full hearts, so XP, streak, goal and path progress stay
  visible [FIX-003] (#67)
- A1 release-candidate playthrough at 375 × 667 with the German voice: all 20 lessons
  played without a wrong answer, de-DE voice and 0.7 slow speed, the 9 changed listen
  transcripts match, the no-voice fallback works [FIX-004] (#68)

## [0.2.0] - 2026-11-12

First playable lesson: a guest goes from onboarding into Lesson 1, plays a full lesson
and sees a results screen. Results are saved on the device.

### Added

- Unit 1 of the English → Spanish course: 5 original lessons [CON-001] (#15)
- Answer checking for every exercise type (`checkAnswer`) [LES-001] (#11)
- XP calculation (`calculateXp`), shipped with the pure streak, hearts and daily-goal
  rules used by v0.3.0 [GAM-002] (#13)
- Lesson player: progress bar, quit dialog and re-queued mistakes, with a
  correct / incorrect feedback panel [LES-002] [LES-003] (#21)
- Multiple-choice and match-pairs exercises [LES-004] [LES-006] (#25)
- Word-bank translate and listen exercises, with normal and slow audio
  [LES-005] [LES-007] (#27)
- Lesson results screen [LES-008] (#29)
- Course loading, the `/lesson/[lessonId]` route and a temporary lesson list on Learn
  [PLT-007] (#46)
- Lesson results saved on the device, and the results screen mounted after a lesson
  [PLT-008] (#46)
- End-to-end test that plays a full Unit 1 lesson through the real exercise registry
  [LES-INT] (#31)

### Fixed

- Multiple-choice prompts are in English with options in Spanish (course version 2)
  [CON-002] (#36)
- Pressing Enter on a selected multiple-choice option checks the answer [FIX-001] (#37)

## [0.1.0] - 2026-11-12

MVP foundation: a new visitor can open Polyglow, install it, finish onboarding as a guest
and move around an accessible, branded app shell that still loads offline.

### Added

- App shell, routing and bottom navigation [PLT-001] (#20)
- Installable PWA: web app manifest, icons, service worker and offline shell [PLT-002]
  (#28)
- Offline indicator and `useOnlineStatus` hook [PLT-006] (#28)
- Guest mode with an on-device learner profile [PLT-003] (#17)
- Onboarding: choose a course and a daily goal [PLT-004] (#26, restored in #33)
- "Install Polyglow" card and an app-update toast with Refresh [PLT-005] (#42)
- Lumi, the paper-lantern mascot, in 4 poses [GAM-001] (#19)
- Polyglow name and Lumi mascot [BRAND-001] (#3)

### Technical

- Next.js, TypeScript, Tailwind, ESLint, Prettier, Vitest, Playwright and CI
  [CTO-001] (#4); coverage and an e2e CI job [CTO-005] (#22)
- Architecture document and zod contracts for every domain [CTO-002] (#8), with
  contract changes CR-001 (#12), CR-002 (#18) and CR-003 (#23)
- Supabase schema, Row Level Security, guest migration RPC and seed [CTO-003] (#9)
- Design tokens and shared UI primitives (Button, Card, ProgressBar, Modal, Toast)
  [CTO-004] (#14)
- TanStack Query client and provider [CTO-006] (#30)

### Fixed

- Onboarding and product-doc changes accidentally reverted by #27 restored
  [PLT-004] (#33)

[Unreleased]: https://github.com/mahmudul-islam32/lingo/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/mahmudul-islam32/lingo/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/mahmudul-islam32/lingo/releases/tag/v0.1.0
