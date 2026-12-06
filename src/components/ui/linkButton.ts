import { cn } from "./cn";

export type LinkButtonVariant = "primary" | "secondary" | "soft" | "ghost";
export type LinkButtonSize = "md" | "lg";

/*
 * `Button` styles target `:enabled`, which never matches an `<a>`, so links that look like
 * buttons get their own literal class lists (Tailwind needs to see every class literally).
 */
const VARIANT: Record<LinkButtonVariant, string> = {
  primary:
    "bg-primary text-on-primary shadow-3d-primary hover:bg-primary-hover active:translate-y-0.5 active:shadow-3d-primary-pressed",
  secondary:
    "border-2 border-border bg-surface text-fg shadow-3d-card hover:bg-primary-tint active:translate-y-0.5 active:shadow-3d-card-pressed",
  soft: "bg-primary-soft text-primary-fg shadow-3d-soft hover:bg-primary-ring active:translate-y-0.5 active:shadow-3d-soft-pressed",
  ghost: "bg-transparent text-primary hover:bg-primary-tint",
};

const SIZE: Record<LinkButtonSize, string> = {
  md: "min-h-13 px-5",
  lg: "min-h-14 px-6",
};

/**
 * Classes for a `next/link` (or `<a>`) that looks like a `Button` (DES-005). Navigation must
 * be a real link; use this instead of wrapping a `<button>` in a link.
 */
export function linkButtonClassName(
  variant: LinkButtonVariant = "primary",
  size: LinkButtonSize = "lg",
): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-control text-body-lg font-bold select-none",
    "focus-visible:focus-ring motion-safe:transition-[color,background-color,box-shadow,transform] motion-safe:duration-(--duration-instant)",
    VARIANT[variant],
    SIZE[size],
  );
}
