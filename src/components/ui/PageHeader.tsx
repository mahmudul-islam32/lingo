import Link from "next/link";
import { useId, type ReactNode } from "react";
import { cn } from "./cn";
import { ChevronLeftIcon } from "./icons";

export type PageHeaderSize = "tab" | "sub";

export interface PageHeaderProps {
  /** The page title. Rendered as the page's heading (`h1` by default). */
  title: ReactNode;
  /** Optional short description under the title (`text-body`, `fg-muted`); never clamped. */
  description?: ReactNode;
  /** Back link target (e.g. "/practice"). Renders a 44 × 44 `next/link` with a chevron. */
  backHref?: string;
  /** Back handler (e.g. `router.back()`), when there is no fixed target. Ignored with `backHref`. */
  onBack?: () => void;
  /** Accessible name of the back control. Default "Back". */
  backLabel?: string;
  /** Right-hand slot: a stat (hearts), an icon button (settings). Keep it ≤ 2 items. */
  trailing?: ReactNode;
  /**
   * `tab` = top-level tab title (`text-title`, 28 px); `sub` = page with a back control
   * (`text-heading`, 22 px). Default: `sub` when there is a back control, else `tab`.
   */
  size?: PageHeaderSize;
  /** Heading level. Default 1: one `PageHeader` per page renders the page's only `h1`. */
  level?: 1 | 2;
  /** Stick to the top of the scroll container (canvas background covers content). */
  sticky?: boolean;
  /** Id of the heading, e.g. for `aria-labelledby` on the page's `<section>`. */
  titleId?: string;
  className?: string;
}

const BACK =
  "-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-chip text-fg " +
  "hover:bg-primary-tint focus-visible:focus-ring motion-safe:transition-colors motion-safe:duration-(--duration-fast)";

/**
 * Shared page header (DES-005): optional back control, the page title as the page heading,
 * an optional trailing slot and description. 56 px tall row on the canvas background.
 * Visual spec: docs/design/v3/des-005-pageheader-emptystate.html.
 */
export function PageHeader({
  title,
  description,
  backHref,
  onBack,
  backLabel = "Back",
  trailing,
  size,
  level = 1,
  sticky = false,
  titleId,
  className,
}: PageHeaderProps) {
  const generatedId = useId();
  const headingId = titleId ?? generatedId;
  const hasBack = backHref !== undefined || onBack !== undefined;
  const resolvedSize = size ?? (hasBack ? "sub" : "tab");
  const Heading = level === 2 ? "h2" : "h1";
  const back = backHref ? (
    <Link href={backHref} aria-label={backLabel} title={backLabel} className={BACK}>
      <ChevronLeftIcon size={24} />
    </Link>
  ) : onBack ? (
    <button
      type="button"
      aria-label={backLabel}
      title={backLabel}
      onClick={onBack}
      className={BACK}
    >
      <ChevronLeftIcon size={24} />
    </button>
  ) : null;

  return (
    <header
      data-size={resolvedSize}
      className={cn("bg-canvas pb-2", sticky && "sticky top-0 z-10", className)}
    >
      {/* DES-009 9.10: py-1.5 keeps a wrapped title (200 % zoom) off the top edge; a
          one-line row is still 56 px (44 px controls + 12 px fit within min-h-14). */}
      <div className="flex min-h-14 items-center gap-2 py-1.5">
        {back}
        <Heading
          id={headingId}
          className={cn(
            "min-w-0 flex-1 text-balance text-fg",
            resolvedSize === "tab" ? "text-title" : "text-heading",
          )}
        >
          {title}
        </Heading>
        {trailing && <div className="flex shrink-0 items-center gap-2">{trailing}</div>}
      </div>
      {description && (
        // DES-005 review (2026-12-15): never clamped. A cut-off intro can't be expanded and
        // loses content at 200 % zoom (WCAG 1.4.10); keep descriptions short instead.
        <p className={cn("text-body text-fg-muted", hasBack && "pl-11")}>{description}</p>
      )}
    </header>
  );
}
