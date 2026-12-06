import type { ComponentPropsWithRef } from "react";
import { cn } from "./cn";

export interface SwitchProps extends Omit<
  ComponentPropsWithRef<"button">,
  "onChange" | "role" | "aria-checked"
> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Accessible name when there is no visible label wired with `aria-labelledby`. */
  label?: string;
}

/**
 * On/off switch (DES-007): `role="switch"` + `aria-checked`, native button so Space and
 * Enter toggle. Track 51 × 31 inside a 44 px hit area; on = `primary`, off = `border-input`
 * (3.98:1, WCAG 1.4.11). The knob position, not colour alone, shows the state.
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  disabled,
  className,
  type = "button",
  ...rest
}: SwitchProps) {
  return (
    <button
      type={type}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "group inline-flex min-h-11 min-w-13 shrink-0 items-center justify-center rounded-full",
        "focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-[31px] w-[51px] items-center rounded-full p-0.5",
          "motion-safe:transition-colors motion-safe:duration-(--duration-fast)",
          checked ? "bg-primary" : "bg-border-input",
        )}
      >
        <span
          className={cn(
            "size-[27px] rounded-full bg-surface shadow-3d-card-pressed",
            "motion-safe:transition-transform motion-safe:duration-(--duration-fast) motion-safe:ease-out-soft",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </span>
    </button>
  );
}
