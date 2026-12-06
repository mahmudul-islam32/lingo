import type { ReactNode, Ref } from "react";
import { Button, Skeleton, cn } from "@/components/ui";

/*
 * Mirrors `ListRow` (DES-007): same 56 px row, 16 px side padding and 1 px divider inset
 * 16 px. Unlike `ListRow`, the value may wrap ("Finish A2 by 12 Mar 2027" does not fit on
 * one line at 375 px) and the row can hold an inline error under it. Use in a `ListGroup`.
 */
const ITEM =
  "relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 " +
  "not-first:before:left-4 not-first:before:h-px not-first:before:bg-border";
const ROW = "flex min-h-14 w-full items-center gap-3 px-4 py-2";

interface SettingsRowBase {
  /** Row label, rendered as the row's heading (e.g. "Daily goal"). */
  label: string;
  labelId: string;
  /** Current value, e.g. "20 XP / day". */
  value?: ReactNode;
  valueTestId?: string;
  /** `id` of the `<li>` (a deep-link or scroll target). */
  id?: string;
  rowRef?: Ref<HTMLLIElement>;
  /** Inline error under the row; dialogs (portals) can go here too. */
  children?: ReactNode;
}

interface SettingsRowWithAction extends SettingsRowBase {
  /** Accessible name of the button; must include the setting, e.g. "Change daily goal". */
  changeLabel: string;
  /** Visible text of the button. Default "Change" (e.g. "Set" for an empty goal date). */
  actionText?: string;
  onChange: () => void;
  changeRef?: Ref<HTMLButtonElement>;
  control?: never;
}

interface SettingsRowWithControl extends SettingsRowBase {
  /** The row's own control instead of "Change", e.g. a `Switch` labelled by `labelId`. */
  control: ReactNode;
  changeLabel?: never;
  actionText?: never;
  onChange?: never;
  changeRef?: never;
}

export type SettingsRowProps = SettingsRowWithAction | SettingsRowWithControl;

/**
 * One row of Profile's Settings `ListGroup` (DES-007): the label as an `h3`, the value
 * right-aligned in `fg-muted`, and a ghost "Change" / "Set" button whose name includes
 * the setting, or the row's own control (a `Switch`). The dialog it opens is the caller's.
 */
export function SettingsRow({
  label,
  labelId,
  value,
  valueTestId,
  id,
  rowRef,
  children,
  control,
  changeLabel,
  actionText = "Change",
  onChange,
  changeRef,
}: SettingsRowProps) {
  return (
    <li ref={rowRef} id={id} className={cn(ITEM, id && "scroll-mt-4")}>
      <div className={ROW}>
        <h3 id={labelId} className="shrink-0 grow text-body-lg font-semibold text-fg">
          {label}
        </h3>
        {value !== undefined && (
          <span
            data-testid={valueTestId}
            className="min-w-0 text-right text-body text-balance text-fg-muted"
          >
            {value}
          </span>
        )}
        <span className="-mr-2 flex shrink-0 items-center">
          {control !== undefined ? (
            control
          ) : (
            <Button
              ref={changeRef}
              variant="ghost"
              size="sm"
              aria-label={changeLabel}
              onClick={onChange}
              className="min-h-11"
            >
              {actionText}
            </Button>
          )}
        </span>
      </div>
      {children}
    </li>
  );
}

/** Loading placeholder for a settings row: a list item of the same height. */
export function SettingsRowSkeleton() {
  return (
    <li className={cn(ITEM, "flex min-h-14 items-center px-4")}>
      <Skeleton shape="text" className="h-5 w-full" />
    </li>
  );
}

/** Inline save error under a settings row (`role="alert"`). */
export function SettingsRowError({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="mx-4 mb-3 rounded-control border-2 border-danger-border bg-danger-tint px-3 py-2 font-medium text-danger-fg"
    >
      {children}
    </p>
  );
}
