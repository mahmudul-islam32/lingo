import Link from "next/link";
import { useId, type ReactNode, type Ref } from "react";
import { Button } from "./Button";
import { cn } from "./cn";
import { linkButtonClassName } from "./linkButton";
import { Lumi } from "./Lumi";
import type { LumiPose } from "./lumi-poses";

/** A link (`href`, rendered with `next/link`) or a button (`onClick`). */
export type EmptyStateAction =
  | { label: string; href: string; onClick?: never }
  | { label: string; onClick: () => void; href?: never };

export type EmptyStatePlacement = "page" | "inline";

export interface EmptyStateProps {
  /** Lumi's pose. Default `idle`; `happy` for "nothing yet, go do it", `ember` for offline. */
  pose?: LumiPose;
  /** Short heading, e.g. "Nothing to review yet". */
  title: ReactNode;
  /** One or two sentences (`text-body`, `fg-muted`, max 280 px wide). */
  body?: ReactNode;
  /** The one primary action (full width up to 320 px). */
  action?: EmptyStateAction;
  /** Optional quiet text action under the primary one. */
  secondaryAction?: EmptyStateAction;
  /** Heading level. Default 2 (the page `h1` comes from `PageHeader`); 1 on a page without one. */
  headingLevel?: 1 | 2 | 3;
  /**
   * `page` (default) = top-aligned with 15 vh above, for a page that is only this state;
   * `inline` = no extra offset, inside a list or card.
   */
  placement?: EmptyStatePlacement;
  /**
   * Ref to the heading, to move focus to it (e.g. when the state replaces a player). With a
   * ref the heading gets `tabIndex={-1}` and no focus ring: it is a focus target, not a
   * control, and stays out of the Tab order.
   */
  headingRef?: Ref<HTMLHeadingElement>;
  /** Extra content under the body (rare: e.g. a retry hint). */
  children?: ReactNode;
  className?: string;
}

function ActionControl({ action, primary }: { action: EmptyStateAction; primary: boolean }) {
  const width = primary ? "w-full max-w-80" : "min-h-11";
  if (action.href !== undefined) {
    return (
      <Link
        href={action.href}
        className={cn(
          linkButtonClassName(primary ? "primary" : "ghost", "lg"),
          width,
          !primary && "min-h-11",
        )}
      >
        {action.label}
      </Link>
    );
  }
  return (
    <Button
      variant={primary ? "primary" : "ghost"}
      size={primary ? "lg" : "md"}
      onClick={action.onClick}
      className={width}
    >
      {action.label}
    </Button>
  );
}

/**
 * Shared empty / unavailable state (DES-005): Lumi on a tinted halo, a heading, a short
 * body and at most one primary action. Top-aligned, never vertically centred on an empty
 * page. A `<section>` labelled by its heading. Visual spec:
 * docs/design/v3/des-005-pageheader-emptystate.html.
 */
export function EmptyState({
  pose = "idle",
  title,
  body,
  action,
  secondaryAction,
  headingLevel = 2,
  placement = "page",
  headingRef,
  children,
  className,
}: EmptyStateProps) {
  const isFocusTarget = headingRef !== undefined;
  const headingId = useId();
  const Heading = headingLevel === 1 ? "h1" : headingLevel === 3 ? "h3" : "h2";
  return (
    <section
      aria-labelledby={headingId}
      data-placement={placement}
      className={cn(
        "flex flex-col items-center text-center",
        placement === "page" ? "pt-[15vh]" : "py-6",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-32 items-center justify-center rounded-full bg-primary-tint"
      >
        <Lumi pose={pose} size="md" />
      </span>
      <Heading
        ref={headingRef}
        id={headingId}
        tabIndex={isFocusTarget ? -1 : undefined}
        className={cn("mt-4 text-heading text-balance text-fg", isFocusTarget && "outline-none")}
      >
        {title}
      </Heading>
      {body && <p className="mt-2 max-w-70 text-body text-balance text-fg-muted">{body}</p>}
      {children}
      {action && (
        <div className="mt-6 flex w-full flex-col items-center gap-2">
          <ActionControl action={action} primary />
          {secondaryAction && <ActionControl action={secondaryAction} primary={false} />}
        </div>
      )}
    </section>
  );
}
