/**
 * Design tokens needed in TypeScript (e.g. the web app manifest, `<meta name="theme-color">`).
 * The CSS custom properties in `tokens.css` are the source of truth for styling;
 * `tokens.test.ts` checks that these values match it. Design system v2 (CTO-016, ADR-014).
 */
export const BRAND_HEX = {
  /** v2 primary indigo (`--color-primary`). */
  primary: "#4338ca",
  /** v2 3D edge of the primary colour (`--color-primary-edge`). */
  primaryEdge: "#312e81",
  /** v2 coral accent (`--color-accent`). */
  accent: "#f05e3c",
  /** v2 app background (`--color-canvas`): use for `theme-color` and manifest `background_color`. */
  canvas: "#f6f7fb",
  /** v2 card surface (`--color-surface`). */
  surface: "#ffffff",
  /** Deepest indigo of the brand scale (`--color-night-950`). */
  night950: "#1e1b4b",
  /** `--color-night-900`. */
  night900: "#272463",
  /** XP gold / lantern glow (`--color-glow-400`). */
  glow400: "#f5b400",
  /**
   * @deprecated v1 name. There is no dark theme any more (PD-066); this is the light
   * canvas. Use `canvas`.
   */
  canvasDark: "#f6f7fb",
  /** @deprecated v1 name for the light canvas. Use `canvas`. */
  canvasLight: "#f6f7fb",
} as const;

/** Themes the tokens render. v2 is light only (PD-066, ADR-014). */
export const THEMES = ["light"] as const;
/**
 * Value of `<html data-theme>`. `"dark"` is a deprecated v1 value kept for API
 * compatibility: it renders the same light tokens (nothing keys off `data-theme` in v2).
 */
export type Theme = (typeof THEMES)[number] | "dark";

/** One step of the type scale (DES-002). Sizes and line-heights in rem (16 px = 1 rem). */
export interface TypeStep {
  /** `--text-<name>`. */
  size: string;
  lineHeight: string;
  /** Default weight set by the utility; `undefined` = inherited (400 for body text). */
  weight?: number;
  letterSpacing?: string;
}

/**
 * Type-scale tokens (DES-002), mirrored from `tokens.css` (`text-display` … `text-caption`
 * Tailwind utilities). `tokens.test.ts` checks that both agree.
 */
export const TYPE_SCALE = {
  display: { size: "2.125rem", lineHeight: "2.5rem", weight: 800, letterSpacing: "-0.02em" },
  title: { size: "1.75rem", lineHeight: "2.125rem", weight: 800, letterSpacing: "-0.015em" },
  heading: { size: "1.375rem", lineHeight: "1.75rem", weight: 700, letterSpacing: "-0.01em" },
  "body-lg": { size: "1.0625rem", lineHeight: "1.5rem" },
  body: { size: "0.9375rem", lineHeight: "1.375rem" },
  label: { size: "0.8125rem", lineHeight: "1.125rem", weight: 700, letterSpacing: "0.04em" },
  caption: { size: "0.75rem", lineHeight: "1rem", weight: 500 },
  stat: { size: "1.375rem", lineHeight: "1.625rem", weight: 800 },
} as const satisfies Record<string, TypeStep>;

export type TypeScaleStep = keyof typeof TYPE_SCALE;

/**
 * Motion tokens (DES-002) for JavaScript, e.g. a future Framer Motion `transition`
 * (`{ duration: MOTION.duration.base / 1000, ease: MOTION.ease.outSoft }`). CSS uses the
 * `--duration-*` / `--ease-*` custom properties, which collapse under reduced motion; JS
 * callers must check `prefers-reduced-motion` themselves (use `MOTION.reducedDuration`).
 */
export const MOTION = {
  /** Durations in ms. */
  duration: { instant: 80, fast: 140, base: 220, slow: 300, celebrate: 1200 },
  /** Cubic-bezier control points. */
  ease: {
    outSoft: [0.22, 1, 0.36, 1],
    inSoft: [0.4, 0, 1, 1],
    spring: [0.34, 1.56, 0.64, 1],
  },
  /** Duration (ms) every token except `instant` takes under `prefers-reduced-motion`. */
  reducedDuration: 1,
} as const;
