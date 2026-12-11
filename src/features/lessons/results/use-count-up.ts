"use client";

import { useEffect, useState } from "react";
import { MOTION } from "@/components/ui";

/** Upper bound for the XP count-up (LES-008 criterion 11; DES-003 3.20: ≤ 600 ms). */
export const MAX_COUNT_UP_MS = 600;
export const DEFAULT_COUNT_UP_MS = 600;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * True only when the browser can animate and the user has not asked for reduced motion.
 * Without `matchMedia` we cannot tell, so we do not animate.
 */
export function canAnimateCountUp(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia !== "function") return false;
  if (typeof window.requestAnimationFrame !== "function") return false;
  return !window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * CSS `cubic-bezier(x1, y1, x2, y2)` as a function of time (Newton–Raphson on x, then
 * bisection as a fallback). Used for the `ease-spring` token (DES-002), which overshoots
 * slightly before settling.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const slopeX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i += 1) {
      const error = sampleX(u) - t;
      if (Math.abs(error) < 1e-6) return sampleY(u);
      const slope = slopeX(u);
      if (Math.abs(slope) < 1e-6) break;
      u -= error / slope;
    }
    let lo = 0;
    let hi = 1;
    u = t;
    for (let i = 0; i < 30; i += 1) {
      const x = sampleX(u);
      if (Math.abs(x - t) < 1e-6) break;
      if (x < t) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return sampleY(u);
  };
}

/** The `ease-spring` token as a timing function. */
export const easeSpring = cubicBezier(...MOTION.ease.spring);

/**
 * Counts from 0 to `target` with `requestAnimationFrame` in at most 600 ms, eased with the
 * `ease-spring` token (DES-003 3.20). Under `prefers-reduced-motion: reduce` it returns
 * `target` at once (no animation at all); `skip` (a tap on the results screen) jumps to
 * `target`. The screen is only ever mounted on the client, after the lesson's last
 * "Continue".
 */
export function useCountUp(
  target: number,
  durationMs: number = DEFAULT_COUNT_UP_MS,
  skip = false,
): number {
  const [animate] = useState(canAnimateCountUp);
  const [value, setValue] = useState(() => (animate ? 0 : target));
  const duration = Math.min(MAX_COUNT_UP_MS, Math.max(0, durationMs));

  useEffect(() => {
    if (!animate || skip) return;
    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const t = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      // Clamped: the digits never show more XP than earned (DES-003 decision); the spring
      // shapes the pace only.
      setValue(Math.min(target, Math.round(target * easeSpring(t))));
      if (t < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [animate, target, duration, skip]);

  return animate && !skip ? value : target;
}
