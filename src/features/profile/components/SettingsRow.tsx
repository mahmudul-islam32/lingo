import type { ReactNode, Ref } from "react";
import { Button, ListRow, Skeleton, cn } from "@/components/ui";

/*
 * Divider of a `ListRow` (inset 16 px), for the skeleton row, which is not a `ListRow`.
 */
const ITEM =
  "relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 " +
  "not-first:before:left-4 not-first:before:h-px not-first:before:bg-border";

interface SettingsRowBase {
  /** Row label, rendered as the row's heading (e.g. "Daily goal"). */
  label: string;
  labelId: string;
  /** Current value, e.g. "20 XP / day". */
  value?: ReactNode;
  valueTestId?: string;
  /**
   * `id` of the `<li>` (a deep-link or scroll target). To scroll to the row, use
   * `document.getElementById(id)`.
   */
  id?: string;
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
 * One row of Profile's Settings `ListGroup` (DES-007, DES-008): a static `ListRow` with the
 * label as an `h3` (`titleId` names a `Switch`), the value right-aligned in `fg-muted`, and
 * a ghost "Change" / "Set" button whose name includes the setting, or the row's own control.
 * With the 44 px button the row is 68 px, as in the mock-up. The dialog it opens is the
 * caller's; `children` (inline error, dialog) render under the row via `below`.
 */
export function SettingsRow({
  label,
  labelId,
  value,
  valueTestId,
  id,
  children,
  control,
  changeLabel,
  actionText = "Change",
  onChange,
  changeRef,
}: SettingsRowProps) {
  return (
    <ListRow
      id={id}
      className={cn(id && "scroll-mt-4")}
      title={label}
      titleAs="h3"
      titleId={labelId}
      value={value !== undefined ? <span data-testid={valueTestId}>{value}</span> : undefined}
      trailing={
        <span className={cn("flex items-center", control === undefined && "-mr-2")}>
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
      }
      below={children}
    />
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
