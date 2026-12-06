# Design market research (DES-001, 2026-12-06)

Owner: `designer`. Purpose: record how today's leading language-learning, habit and
consumer mobile apps handle visual design, so Polyglow's design decisions rest on
**patterns**, not copies. Nothing here is a screen to reproduce. Polyglow keeps its own
name, Lumi, its indigo / coral / glow palette (ADR-014) and its own illustrations.

**Brand/IP reminder.** We learn from patterns only. We never use another app's name,
mascot, brand colours, fonts, sounds, illustrations or screens. The category leader in
gamified language learning is deliberately not named in this document.

**Method and limits.** Web searches (Dec 2026) over design-system publications, platform
guidelines, product blogs, design critiques and practitioner write-ups. Direct page
fetching was blocked in this environment, so findings come from search summaries of
the sources listed; vendor blogs are treated as directional, not as evidence. No
competitor screenshots were collected or stored.

---

## 1. The big platform shifts (2025–2026)

| Shift | What it means | Source |
|---|---|---|
| **Apple "Liquid Glass"** (iOS/iPadOS/macOS 26, June 2025) | One design language across all Apple platforms; a translucent, light-reactive material for controls and navigation that floats above content. Tab bars shrink on scroll and expand when scrolling back; many buttons become floating. Readability is protected with opaque or lightly blurred fallbacks; custom elements need their own fallbacks. | [Apple Newsroom](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/), [Engadget](https://www.engadget.com/mobile/smartphones/apples-new-liquid-glass-design-is-its-biggest-visual-update-in-years-172158766.html), [Firefox Acorn: iOS 26 and Liquid Glass](https://acorn.firefox.com/latest/mobile/patterns/i-os-26-and-liquid-glass-w2oH48nk) |
| **Material 3 Expressive** (Google, May 2025) | Research-led (46 studies, 18,000+ participants): bolder type, richer shape (35-shape library with built-in morphing), spring-based motion driven by **tokens**. Key elements were found up to 4× faster in eye-tracking tests. | [Google Design: Expressive Material research](https://design.google/library/expressive-material-design-google-research), [Dezeen](https://www.dezeen.com/2025/05/28/google-ushers-in-age-of-expressive-interfaces-with-material-design-update/amp/), [Android: M3 Expressive design language](https://developer.android.com/design/ui/wear/guides/get-started/design-language) |
| **Motion as function, with an off switch** | 2026 trend write-ups agree: motion should signal meaning (state change, hierarchy), not decorate, and honouring "Reduce motion" is itself a headline trend. | [DesignRush 2026 trends](https://www.designrush.com/agency/mobile-app-design-development/trends/mobile-app-design-trends), [Lyssna app design trends](https://www.lyssna.com/en/blog/app-design-trends), [Tubik: UI trends 2026](https://blog.tubikstudio.com/ui-design-trends-2026) |
| **Expressive but disciplined type** | A single family across the product, a tight scale, big confident headlines, occasional subtle kinetic type for moments that matter. | [Moburst 2026 trends](https://www.moburst.com/blog/top-mobile-web-design-trends/), [UX Pilot 2026 trends](https://uxpilot.ai/blogs/mobile-app-design-trends) |
| **Accessible colour as a default** | High-contrast, inclusive palettes; colour systems defined as semantic tokens, not hex values per screen. | [Envato: colour trends 2026](https://elements.envato.com/learn/c/design/mobile), [daisyUI: 18 UI trends 2026](https://trends.daisyui.com/ui-design-trends-2026/) |

**Take-away for Polyglow.** We are a PWA, so we do not imitate glass materials (expensive,
contrast-risky in a browser). What we take: **tokenised motion** (durations + easings +
springs as named tokens), a **tight type scale**, **semantic colour tokens only**, larger
and more confident headlines, floating / compact bottom chrome, and reduce-motion as a
first-class state.

---

## 2. Language-learning apps: patterns by screen

Apps looked at (public pages, store listings, product blogs, critiques): Babbel, Busuu,
Memrise, Speak, Praktika, CapWords (Apple Design Award 2025, Delight and Fun), and the
gamified category leader (patterns only).

### 2.1 Onboarding
- **Value before sign-up.** The strongest flows run the first lesson before asking for an
  account. Polyglow already does this (guest mode, PD-087). ([Appcues](https://www.appcues.com/blog/best-user-onboarding-examples), [Adapty](https://adapty.io/blog/markdown/how-to-fix-your-onboarding-flow.md))
- **Few, personal questions with a visible progress bar**, each screen with one decision
  and a big bottom CTA; better still, show the payoff of the answers during the survey
  (e.g. "Your plan: 2 lessons a day"). ([Appcues: mobile onboarding](https://www.appcues.com/blog/mobile-app-user-onboarding-statistics), [UXCam: 10 apps with great onboarding](https://uxcam.com/blog/10-apps-with-great-user-onboarding/))
- **An emotional first screen.** The 2025 trend is an illustrated hero / character
  moment on screen one, not a text-only page. ([dev.to: onboarding first-screen trends](https://dev.to/paywallpro/onboarding-first-screen-trends-emotional-hooks-are-back-because-they-never-left-74d))
- **Character on every step** (habit apps such as Finch place the mascot on most
  onboarding screens), but critiques warn against overwhelming the first minutes:
  progressive disclosure. ([Pratt IxD critique of Finch](https://ixd.prattsi.org/2025/09/design-critique-finch-ios-app-2/), [ScreensDesign: Finch](https://screensdesign.com/apps/finch-self-care-pet/?av=4247&id=575&vt=1))

### 2.2 Home / path
- Two models dominate: **a vertical path of nodes** (gamified apps) and **a course
  overview list of units/lessons with progress** (Babbel's "Learn" tab, Busuu, Memrise).
  Both put **one obvious "continue" action** at the top of the fold. ([Babbel support: new app interface](https://support.babbel.com/hc/en-gb/articles/25075048448274--New-app-interface), [Busuu: redesigned app](https://blog.busuu.com/busuu-new-features/))
- Memrise's 2025 redesign moved from abstract points to **measures of real ability**
  (words known, speaking readiness) and goal-based lists. Progress shown in human terms
  beats raw counters. ([Memrise: new experience](https://explore.memrise.com/new-experience), [Memrise walkthrough](https://www.memrise.com/blog/team-update-full-walkthrough))
- Path nodes in leading apps carry **almost no text**: the node shape + state carries the
  meaning; titles show on demand (tap / popover). Dense labels under every node are a
  sign of an unfinished path.

### 2.3 Lesson screens
- **One task per screen, a big prompt, large tap targets, the CTA pinned at the bottom**
  in a fixed footer that turns into the feedback sheet. Universal.
- **Speaking and conversation are the 2025 growth area** (Babbel Speak launched Sept 2025,
  Speak, Praktika): voice-first screens with a large mic button, live transcript and
  gentle per-word feedback. ([Babbel Speak press release](https://www.babbel.com/press/en-us/releases/babbel-speak), [Engadget: best language apps 2025](https://www.engadget.com/apps/best-language-learning-app-120001600.html))
- Exercise-type labels are written for the learner ("New word", "Listen", "Translate"),
  never as internal type names.
- CapWords shows the "delight" ceiling: real-world objects become collectible stickers;
  a single crisp, playful idea beats many decorations. ([Apple Design Awards 2025](https://developer.apple.com/design/awards/2025/))

### 2.4 Feedback (correct / incorrect)
- Bottom sheet slides up (≈200–250 ms), colour-coded but **never colour-only** (icon +
  heading), a short encouraging line, the correct answer in large type, and one big
  CTA. A small mascot reaction is common; sound + haptic are paired with the visual.
- Micro-interaction guidance: 100–300 ms for UI feedback; pair haptics with visuals, keep
  them short, scale intensity to significance, disable under reduced motion.
  ([UXmatters 2025](https://www.uxmatters.com/mt/archives/2025/10/evoking-emotion-and-enhancing-engagement-with-microinteractions.php), [EL Passion](https://www.elpassion.com/blog/what-are-micro-interactions-in-ux), [Mobiloud](https://www.mobiloud.com/blog/micro-interactions-mobile-apps))

### 2.5 Results / celebration
- A short, **skippable** celebration (character + burst), then 2–3 key numbers, then the
  streak / goal update, then one CTA. Big celebrations are **reserved for real
  milestones** (first lesson, streak milestones, level complete) so they keep meaning;
  animations never block the next action. ([Eleken: micro-interactions](https://www.eleken.co/blog-posts/micro-interactions), [VP0 micro-interactions](https://vp0.com/blogs/tag/microinteractions))

### 2.6 Streaks
- Streak = loss-aversion + Zeigarnik effect; it is powerful and has a dark side
  (anxiety, shame, compulsive use). Good systems state the rule clearly, offer **grace /
  freeze / repair**, celebrate milestones, and avoid shame language. ([Smashing Magazine, Feb 2026: Designing a streak system](https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/), [ScreensDesign: streak design examples](https://screensdesign.com/articles/mobile-app-streak-design-examples/))
- Removing streak visibility angers users (Habitify reviews); keep the count visible in
  the top bar and on the profile. ([Habitify on the App Store](https://apps.apple.com/app/id1111447047))
- Critics note "streak plateau": high-frequency, low-depth use. Pair the streak with a
  depth signal (words learned, accuracy, review done). ([dev.to: gamified streaks and shallow learning](https://dev.to/qcrao/why-i-avoided-gamification-in-a-vocabulary-tool-for-adult-learners-dl6))

### 2.7 Profile
- Header with avatar + name + "learning X since …", a 2×2 stat grid, one chart (weekly
  XP vs goal), then **grouped settings lists** (inset grouped rows with dividers, iOS
  Settings style), not one card per row.

### 2.8 Paywall (not built yet; for v1.x planning)
- Shown in context (after value), single focused offer (often annual) with a trial
  timeline, plain "Continue" CTA, visible close, no dark patterns (Apple review checks
  them). Simpler paywalls often convert better; test rather than copy "best practices".
  ([RevenueCat: how top apps approach paywalls](https://www.revenuecat.com/blog/growth/how-top-apps-approach-paywalls/), [RevenueCat: paywall redesign case studies](https://www.revenuecat.com/blog/growth/paywall-redesigns-case-studies), [RevenueCat: essential paywall guide](https://www.revenuecat.com/blog/growth/guide-to-mobile-paywalls-subscription-apps))

---

## 3. Typography

| Pattern | Notes |
|---|---|
| One family, one tight scale | 6–8 named sizes across the whole app (display, title, heading, body-lg, body, label, caption). Platform guidance treats ~17 px as the comfortable body default on iOS and scales with Dynamic Type. ([Apple HIG: Typography](https://developer.apple.com/design/human-interface-guidelines/typography)) |
| Big, bold, tight headlines | 28–34 px titles with negative tracking (−1 to −2 %), 800 weight for display moments (results, welcome). |
| Rounded figures for numbers | Counters (XP, streak, time) in rounded / tabular figures read as "game" without a novelty font. Polyglow already does this (`font-num`). |
| Uppercase eyebrows, sparingly | One eyebrow per block, 12–13 px, +4 % tracking. More than one per card reads as noise. |
| Native stacks are legitimate | Our owner chose system stacks (TELC-002): zero download, native rendering. We keep that and get personality from size, weight and spacing, not a brand font. |

## 4. Colour

- **Calm canvas + one confident brand colour + one accent** is the dominant look
  (off-white canvas, a saturated primary for CTAs and progress, a warm accent for
  "now" / streak). Polyglow's indigo + coral + glow already fits this.
- **Semantic tokens only** (surface, fg, primary, success, danger, …), with a scale behind
  them; never hex in features.
- **Feedback colours are functional**, desaturated tints for sheets and strong fills for
  CTAs; colour is never the only signal.
- **Controls need a 3:1 boundary** (WCAG 2.2, 1.4.11): many apps fail this on light
  inputs; the good ones use a mid-grey outline or a filled field.

## 5. Motion

- Token-driven: `fast` ≈ 100–150 ms (press, toggle), `base` ≈ 200–250 ms (sheet, page
  element), `slow` ≈ 300 ms (layout), springs for playful moments (node pop, XP count),
  celebration ≤ 1.2 s and skippable.
- Shared-element / morph transitions for continuity (node → lesson header; option → feedback).
- Reduced motion: replace movement with opacity, keep state changes instant.

## 6. Illustration and character

- **A single owned character with a pose library** used at emotional moments (welcome,
  empty states, feedback, results), not as decoration everywhere. Finch and the category
  leader both show that a character's *emotional range* (happy, thinking, sleepy, proud)
  matters more than detail.
- Flat vector, thick consistent stroke, 2–3 brand colours per pose, a soft halo behind the
  character to separate it from the canvas.
- "Unlit / sleepy" states must still look friendly; avoid muddy or dirty-looking fills.

## 7. What this means for Polyglow (summary)

1. Add **type-scale and motion tokens**; the app currently has 17 ad-hoc font sizes and no
   motion tokens (see audit).
2. Make the **first screen and empty states emotional** with Lumi poses; trim text
   everywhere else.
3. **Path nodes speak with shape**, not three lines of text each.
4. **Lesson flow**: learner-facing labels, balanced option layouts, consistent tile styles,
   a sheet that slides, a skippable celebration.
5. **Grouped settings**, one page-header pattern, consistent empty / error states.
6. Keep streaks kind: clear rule, milestone celebrations, no shame copy (habit protection
   is planned in v0.7.0).

## Sources (all accessed 2026-12-05/06)

- Apple Newsroom, "Apple introduces a delightful and elegant new software design" (June 2025): https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/
- Engadget, "Apple's new Liquid Glass design…": https://www.engadget.com/mobile/smartphones/apples-new-liquid-glass-design-is-its-biggest-visual-update-in-years-172158766.html
- Firefox Acorn, "iOS 26 and Liquid Glass": https://acorn.firefox.com/latest/mobile/patterns/i-os-26-and-liquid-glass-w2oH48nk
- Google Design, "Expressive Material Design research": https://design.google/library/expressive-material-design-google-research
- Dezeen, Material 3 Expressive (May 2025): https://www.dezeen.com/2025/05/28/google-ushers-in-age-of-expressive-interfaces-with-material-design-update/amp/
- Android Developers, M3 Expressive design language: https://developer.android.com/design/ui/wear/guides/get-started/design-language
- Apple HIG, Typography: https://developer.apple.com/design/human-interface-guidelines/typography
- Apple Design Awards 2025: https://developer.apple.com/design/awards/2025/
- DesignRush, mobile app design trends 2026: https://www.designrush.com/agency/mobile-app-design-development/trends/mobile-app-design-trends
- Moburst, app design trends 2026: https://www.moburst.com/blog/top-mobile-web-design-trends/
- UX Pilot, mobile app design trends: https://uxpilot.ai/blogs/mobile-app-design-trends
- Tubik, UI design trends 2026: https://blog.tubikstudio.com/ui-design-trends-2026
- Lyssna, app design trends: https://www.lyssna.com/en/blog/app-design-trends
- daisyUI, UI design trends 2026: https://trends.daisyui.com/ui-design-trends-2026/
- Envato, colour scheme trends 2026: https://elements.envato.com/learn/c/design/mobile
- Babbel support, new app interface: https://support.babbel.com/hc/en-gb/articles/25075048448274--New-app-interface
- Babbel press, Babbel Speak: https://www.babbel.com/press/en-us/releases/babbel-speak
- Busuu blog, new version: https://blog.busuu.com/busuu-new-features/
- Memrise, new experience: https://explore.memrise.com/new-experience
- Memrise, full walkthrough: https://www.memrise.com/blog/team-update-full-walkthrough
- Engadget, best language learning apps 2025: https://www.engadget.com/apps/best-language-learning-app-120001600.html
- Smashing Magazine, "Designing a streak system" (Feb 2026): https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/
- ScreensDesign, streak design examples: https://screensdesign.com/articles/mobile-app-streak-design-examples/
- ScreensDesign, Finch screens: https://screensdesign.com/apps/finch-self-care-pet/?av=4247&id=575&vt=1
- Pratt IxD, design critique of Finch (Sept 2025): https://ixd.prattsi.org/2025/09/design-critique-finch-ios-app-2/
- Habitify on the App Store: https://apps.apple.com/app/id1111447047
- Appcues, best onboarding examples: https://www.appcues.com/blog/best-user-onboarding-examples
- Appcues, mobile onboarding guide: https://www.appcues.com/blog/mobile-app-user-onboarding-statistics
- Adapty, how to fix your onboarding flow: https://adapty.io/blog/markdown/how-to-fix-your-onboarding-flow.md
- UXCam, 10 apps with great onboarding: https://uxcam.com/blog/10-apps-with-great-user-onboarding/
- dev.to, onboarding first-screen trends: https://dev.to/paywallpro/onboarding-first-screen-trends-emotional-hooks-are-back-because-they-never-left-74d
- UXmatters, microinteractions (Oct 2025): https://www.uxmatters.com/mt/archives/2025/10/evoking-emotion-and-enhancing-engagement-with-microinteractions.php
- EL Passion, micro-interactions (Dec 2025): https://www.elpassion.com/blog/what-are-micro-interactions-in-ux
- Mobiloud, micro-interactions in mobile apps: https://www.mobiloud.com/blog/micro-interactions-mobile-apps
- Eleken, micro-interactions: https://www.eleken.co/blog-posts/micro-interactions
- VP0, microinteractions: https://vp0.com/blogs/tag/microinteractions
- RevenueCat, how top apps approach paywalls: https://www.revenuecat.com/blog/growth/how-top-apps-approach-paywalls/
- RevenueCat, paywall redesign case studies: https://www.revenuecat.com/blog/growth/paywall-redesigns-case-studies
- RevenueCat, guide to mobile paywalls: https://www.revenuecat.com/blog/growth/guide-to-mobile-paywalls-subscription-apps
