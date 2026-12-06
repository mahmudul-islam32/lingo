import type { ComponentPropsWithRef } from "react";
import { cn } from "./cn";
import { CheckIcon, CrossIcon } from "./icons";

export type WordTileStatus = "correct" | "incorrect";

export interface WordTileProps extends ComponentPropsWithRef<"button"> {
  /**
   * Selected (e.g. the first tile of a match pair): indigo tint and border. When the prop is
   * given (true or false) the tile is a toggle with `aria-pressed`; omit it for tiles that
   * are plain actions (word-bank "Add cómo").
   */
  selected?: boolean;
  /** Already paired / used up: muted and flat. Usually also `disabled` by the caller. */
  matched?: boolean;
  /**
   * The empty slot a word-bank tile leaves behind. Renders a decorative box of the same size
   * (`aria-hidden`, not a button), so the bank does not reflow.
   */
  placeholder?: boolean;
  /** After checking: green or red tile with a check / cross (never colour alone). */
  status?: WordTileStatus;
}

const BASE =
  "relative inline-flex min-h-12 items-center justify-center gap-1.5 rounded-chip border-2 px-4 py-3 " +
  "text-center text-body-lg font-semibold select-none";

/**
 * One look for "a word you tap" (DES-002): multiple-choice text tiles, match-pair tiles
 * and word-bank tiles. A native `<button>`; keyboard handling stays with the caller.
 */
export function WordTile({
  selected,
  matched = false,
  placeholder = false,
  status,
  type = "button",
  className,
  children,
  ...rest
}: WordTileProps) {
  if (placeholder) {
    return (
      <span
        aria-hidden="true"
        data-placeholder=""
        className={cn(BASE, "border-transparent bg-surface-raised text-transparent", className)}
      >
        {children}
      </span>
    );
  }
  const frame =
    status === "correct"
      ? "border-success bg-success-soft text-success-fg shadow-3d-success"
      : status === "incorrect"
        ? "border-danger bg-danger-tint text-danger-fg shadow-3d-danger"
        : matched
          ? "border-transparent bg-surface-raised text-fg-muted"
          : selected
            ? "border-primary bg-primary-tint text-primary-fg shadow-3d-soft"
            : "border-border bg-surface text-fg shadow-3d-neutral enabled:hover:border-primary-ring " +
              "enabled:active:translate-y-0.5 enabled:active:shadow-3d-neutral-pressed";
  return (
    <button
      type={type}
      aria-pressed={selected}
      data-selected={selected ? "" : undefined}
      data-matched={matched ? "" : undefined}
      data-status={status}
      className={cn(
        BASE,
        "focus-visible:focus-ring disabled:cursor-not-allowed",
        "motion-safe:transition-[border-color,background-color,box-shadow,transform] motion-safe:duration-(--duration-fast)",
        frame,
        className,
      )}
      {...rest}
    >
      {status === "correct" && <CheckIcon size={16} className="shrink-0" />}
      {status === "incorrect" && <CrossIcon size={14} className="shrink-0" />}
      <span className="min-w-0">{children}</span>
    </button>
  );
}
