import Link from "next/link";
import { useId, type ReactNode } from "react";
import { cn } from "./cn";
import { ChevronRightIcon } from "./icons";

export interface ListGroupProps {
  /** Section label above the card ("Settings"), rendered as a heading. Optional. */
  label?: ReactNode;
  /** Heading level of the label. Default 2. */
  labelLevel?: 2 | 3;
  /** `ListRow`s. */
  children: ReactNode;
  className?: string;
}

/**
 * Grouped list card (DES-007): one white card, rows separated by 1 px dividers inset 16 px.
 * A `<section>` labelled by its label, holding a `<ul>`. Visual spec:
 * docs/design/v3/des-007-listgroup.html.
 */
export function ListGroup({ label, labelLevel = 2, children, className }: ListGroupProps) {
  const labelId = useId();
  const Heading = labelLevel === 3 ? "h3" : "h2";
  return (
    <section
      aria-labelledby={label ? labelId : undefined}
      className={cn("flex flex-col", className)}
    >
      {label && (
        <Heading id={labelId} className="eyebrow mb-2 px-1 text-fg-muted">
          {label}
        </Heading>
      )}
      {/* `@container`: rows reflow when the card is narrower than 15rem (DES-009, 200 % zoom). */}
      <ul className="@container overflow-hidden rounded-card border-2 border-border bg-surface shadow-3d-card">
        {children}
      </ul>
    </section>
  );
}

export interface ListRowProps {
  /** Row title (`text-body-lg` 600). Part of the accessible name of an interactive row. */
  title: ReactNode;
  /**
   * Current value, right-aligned (`text-body`, `fg-muted`), e.g. "20 XP / day". A long value
   * ("Finish A2 by 12 Mar 2027") wraps onto balanced lines in its half of the row.
   */
  value?: ReactNode;
  /**
   * Element of the title. Default `span`; `h3` (or `h2`) makes the title a heading, e.g. so
   * screen-reader users can jump between settings. Static and link rows only: a button row
   * always uses `span` (a `<button>` may not hold a heading).
   */
  titleAs?: "span" | "h2" | "h3";
  /** `id` of the title element, e.g. to label the row's `Switch` with `aria-labelledby`. */
  titleId?: string;
  /** `id` of the `<li>` (a deep-link or scroll target). */
  id?: string;
  /**
   * Content inside the `<li>` under the row, outside the row's control: an inline error
   * (`role="alert"`), a hint. Keep it short; it is not part of the row's accessible name.
   */
  below?: ReactNode;
  /** Secondary line under the title (`text-body`, `fg-muted`). */
  description?: ReactNode;
  /** Decorative leading visual (40 px icon tile, avatar, Lumi `sm`). Rendered `aria-hidden`. */
  leading?: ReactNode;
  /**
   * Trailing control for a static row (a "Change" button, a `Switch`). Not allowed together
   * with `href` / `onClick`: a row is either one control or holds one.
   */
  trailing?: ReactNode;
  /** Whole row is a link (with a chevron). */
  href?: string;
  /** Whole row is a button (with a chevron). Ignored with `href`. */
  onClick?: () => void;
  className?: string;
}

const ROW = "flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left";
/**
 * DES-009 (WCAG 1.4.10, 200 % zoom): in a card narrower than 15rem (240 px) the row wraps:
 * the title gets its own line, the value goes under it left-aligned, and a static row's
 * trailing control gets its own line, so nothing overflows the card. Wider cards: unchanged.
 * (No negative margin on the control: a `Switch`'s focus ring must keep clear of the card.)
 */
const NARROW_ROW = "@max-[15rem]:flex-wrap @max-[15rem]:gap-y-1";
const NARROW_TITLE = "@max-[15rem]:basis-full";
const NARROW_VALUE = "@max-[15rem]:text-left";
const NARROW_TRAILING = "@max-[15rem]:basis-full";
/** DES-009 9.20: the decorative leading tile gives its 52 px to the title in a narrow card. */
const NARROW_LEADING = "@max-[15rem]:hidden";
const INTERACTIVE =
  "hover:bg-primary-tint focus-visible:focus-ring focus-visible:-outline-offset-4 " +
  "motion-safe:transition-colors motion-safe:duration-(--duration-fast)";
const DIVIDER =
  "relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 " +
  "not-first:before:left-4 not-first:before:h-px not-first:before:bg-border";

/** One row of a `ListGroup` (`<li>`). Min height 56 px, padding 16 px. */
export function ListRow({
  title,
  titleAs = "span",
  titleId,
  id,
  below,
  value,
  description,
  leading,
  trailing,
  href,
  onClick,
  className,
}: ListRowProps) {
  const interactive = href !== undefined || onClick !== undefined;
  const isButton = href === undefined && onClick !== undefined;
  const Title = isButton ? "span" : titleAs;
  // A heading may not sit in a <span>; outside a <button> the column can be a <div>.
  const Column = Title === "span" ? "span" : "div";
  const content = (
    <>
      {leading && (
        <span aria-hidden="true" className={cn("inline-flex shrink-0", NARROW_LEADING)}>
          {leading}
        </span>
      )}
      <Column
        className={cn(
          "flex flex-col",
          // With a value, title and value share the row equally and both may wrap; neither
          // shrinks below its longest word. Without one the title takes all the free space.
          value ? cn("flex-1", NARROW_TITLE) : "min-w-0 flex-1",
        )}
      >
        <Title id={titleId} className="text-body-lg font-semibold text-fg">
          {title}
        </Title>
        {description && (
          <>
            {" "}
            <span className="text-body text-fg-muted">{description}</span>
          </>
        )}
      </Column>
      {/* Whitespace text nodes keep words apart in the accessible name; flex ignores them. */}
      {value && " "}
      {value && (
        <span
          className={cn("flex-1 text-right text-body text-balance text-fg-muted", NARROW_VALUE)}
        >
          {value}
        </span>
      )}
      {interactive ? (
        <ChevronRightIcon size={20} className="shrink-0 text-fg-muted" />
      ) : (
        trailing && (
          <span className={cn("flex shrink-0 items-center", NARROW_TRAILING)}>{trailing}</span>
        )
      )}
    </>
  );
  return (
    <li id={id} className={cn(DIVIDER, className)}>
      {href !== undefined ? (
        <Link href={href} className={cn(ROW, NARROW_ROW, INTERACTIVE)}>
          {content}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cn(ROW, NARROW_ROW, INTERACTIVE)}>
          {content}
        </button>
      ) : (
        <div className={cn(ROW, NARROW_ROW)}>{content}</div>
      )}
      {below}
    </li>
  );
}
