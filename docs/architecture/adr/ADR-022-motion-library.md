# ADR-022: Framer Motion (`motion`) is installed; CSS tokens first, `LazyMotion` + `m` only

- **Status:** accepted
- **Date:** 2026-12-06
- **Ticket:** CTO-026 (asked by DES-001 / DES-002)
- **Amends:** ADR-004 §5 ("Motion without a library"), ARCHITECTURE.md performance rules

## Context

`CLAUDE.md` lists Framer Motion in the stack, and ADR-004 §5 allows it for layout and exit
animations, but it was never added to `package.json`. The designer's audit (DES-001) found
11 ad-hoc durations and no motion tokens; DES-002 adds CSS motion tokens and a `MOTION`
export in `tokens.ts` "for JS / a future Framer Motion". Developers can't add dependencies
(root tooling is cto-owned), so without it every DES ticket that needs an exit or layout
animation would stop for a cto round trip.

## Decision

1. **Add the `motion` package now** (the current name of Framer Motion; `framer-motion` is
   the same library under its old name), pinned like our other dependencies. Nothing imports
   it in this change, so no route bundle grows.
2. **CSS first.** Enter animations, press feedback, colour and opacity changes use the DES-002
   CSS tokens (`--duration-*`, `--ease-*`, `--animate-*`) with the `motion-safe:` variant, as
   ADR-004 §5 says. Use `motion` only for what CSS can't do well: exit animations
   (`AnimatePresence`), layout / shared-element moves (`layout`, `layoutId`), drag and
   gesture-driven motion, and spring-driven number or progress changes.
3. **Only `LazyMotion` + `m`.** Import from `"motion/react"`. Wrap the animated subtree in
   `<LazyMotion features={domAnimation} strict>` (`domMax` only where `layout` / drag need it)
   and use `m.div` etc. ESLint enforces this: importing `framer-motion`, or the `motion`
   component from `"motion/react"`, is an error (`no-restricted-imports`).
4. **Reduced motion.** Every `motion` subtree respects `prefers-reduced-motion`: wrap it in
   `<MotionConfig reducedMotion="user">` (transforms off, opacity kept), or branch on
   `useReducedMotion()`. Durations and easings come from `MOTION` in `tokens.ts`, never
   literals, so CSS and JS animations match.
5. **Budget.** A route that imports `motion` still meets the first-load JS budget
   (ARCHITECTURE.md, ≤ 170 KB gzip). Prefer importing it in client components that load
   after first paint (results screen, sheets, dialogs) rather than the shell.
6. **Shared primitives stay library-free** unless a DES ticket says otherwise and the cto
   reviews the bundle impact in that PR (ADR-004 §5).

## Consequences

- Designer and developers can use exit / layout animations without asking for a dependency.
- One more dependency to keep updated; it is a well-known, widely used library.
- Tests: jsdom has no layout engine, so in Vitest assert the end state (wait for it with
  `findBy…` / `waitFor`), never an intermediate frame. Playwright e2e that check layout or run axe right after an
  interaction use `reducedMotion: "reduce"` (as several specs already do).

## Alternatives considered

- **Install it later, in the first ticket that needs it:** cheaper by one lockfile entry, but
  a cto round trip per ticket and a dev PR touching root tooling. Rejected.
- **CSS only, no library:** fine for DES-002, but exit and layout animations in CSS need
  hand-written state machines per component. Rejected as the only option.
- **Full `motion` components everywhere:** simplest API, about 30 KB more per route. Rejected.
