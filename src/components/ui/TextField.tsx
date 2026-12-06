import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { cn } from "./cn";
import { AlertIcon } from "./icons";

export interface TextFieldProps extends Omit<ComponentPropsWithRef<"input">, "size"> {
  /** Visible label, linked to the input with `htmlFor` (it is the accessible name). */
  label: ReactNode;
  /** Helper text under the input, linked with `aria-describedby`. */
  hint?: ReactNode;
  /**
   * Error message. When set, the input is `aria-invalid`, gets the red outline and the
   * message (with an icon, never colour alone) is linked with `aria-describedby`. It is not
   * a live region: announce form-level errors (e.g. with focus or a status) in the form.
   */
  error?: ReactNode;
  /** Classes for the wrapper (`className` goes to the `<input>`). */
  containerClassName?: string;
}

/**
 * Labelled text input (DES-002, design system v3). 48 px min height, 2 px outline at
 * >= 3:1 (WCAG 1.4.11), 17 px text so iOS does not zoom on focus. A native `<input>`:
 * every input prop (`type`, `value`, `onChange`, `autoComplete`, `ref`, …) is passed through.
 *
 * | State | Outline | Ring |
 * |---|---|---|
 * | default | `border-input` | none |
 * | hover | `fg-muted` | none |
 * | focus-visible | `primary` | 3 px `primary-ring` |
 * | invalid | `danger-border-strong` | none (focus: 3 px `danger-soft`) |
 * | disabled | `border` | none, `surface-raised` fill |
 */
export function TextField({
  label,
  hint,
  error,
  id,
  className,
  containerClassName,
  "aria-describedby": describedByProp,
  "aria-invalid": ariaInvalid,
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const invalid = Boolean(error);
  const describedBy =
    [describedByProp, hint ? hintId : null, invalid ? errorId : null].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      <label htmlFor={inputId} className="text-body font-semibold text-fg">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={invalid ? true : ariaInvalid}
        aria-describedby={describedBy}
        data-invalid={invalid ? "" : undefined}
        className={cn(
          "min-h-12 w-full min-w-0 rounded-control border-2 bg-surface px-4 text-body-lg text-fg",
          "placeholder:text-fg-muted focus-visible:ring-3 focus-visible:outline-hidden",
          "motion-safe:transition-[border-color,box-shadow] motion-safe:duration-(--duration-fast)",
          invalid
            ? "border-danger-border-strong focus-visible:ring-danger-soft"
            : "border-border-input hover:border-fg-muted focus-visible:border-primary focus-visible:ring-primary-ring",
          "disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-raised disabled:text-fg-muted",
          className,
        )}
        {...rest}
      />
      {hint && (
        <p id={hintId} className="text-label font-medium tracking-normal text-fg-muted">
          {hint}
        </p>
      )}
      {invalid && (
        <p
          id={errorId}
          className="flex items-start gap-1.5 text-label font-semibold tracking-normal text-danger-fg"
        >
          <AlertIcon size={16} className="mt-px shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
