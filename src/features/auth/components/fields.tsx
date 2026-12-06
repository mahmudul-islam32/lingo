"use client";

import { useId, useState, type Ref } from "react";
import { TextField as SharedTextField, cn } from "@/components/ui";
import { AUTH_COPY } from "../messages";

export interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "email" | "text";
  autoComplete: string;
  error?: string | null;
  hint?: string;
  inputRef?: Ref<HTMLInputElement>;
  disabled?: boolean;
  name: string;
}

/**
 * A labelled input for the auth forms: the shared `TextField` (DES-002/DES-006: 3:1
 * outline, WCAG 1.4.11) with a value-based `onChange`. The hint and the error are linked
 * with `aria-describedby` (PLT-010 AC 3).
 */
export function TextField({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  error,
  hint,
  inputRef,
  disabled,
  name,
}: TextFieldProps) {
  return (
    <SharedTextField
      ref={inputRef}
      label={label}
      hint={hint}
      error={error || undefined}
      name={name}
      type={type}
      inputMode={type === "email" ? "email" : undefined}
      autoCapitalize={type === "email" ? "none" : undefined}
      spellCheck={type === "email" ? false : undefined}
      autoComplete={autoComplete}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export interface PasswordFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "new-password" | "current-password";
  error?: string | null;
  hint?: string;
  inputRef?: Ref<HTMLInputElement>;
  disabled?: boolean;
  name: string;
  /** Name of the toggle; distinct per field when a form has two (PLT-012). */
  toggleLabel?: string;
}

/**
 * Password input with a "Show password" toggle (`aria-pressed`, PLT-010 AC 9). The input is
 * the shared `TextField`, so it has the same 3:1 outline as the email field (DES-006).
 */
export function PasswordField({
  label = AUTH_COPY.password,
  value,
  onChange,
  autoComplete,
  error,
  hint,
  inputRef,
  disabled,
  name,
  toggleLabel = AUTH_COPY.showPassword,
}: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <SharedTextField
        ref={inputRef}
        id={id}
        label={label}
        hint={hint}
        error={error || undefined}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        aria-pressed={visible}
        aria-controls={id}
        onClick={() => setVisible((v) => !v)}
        className={cn(
          // -ml-2: the checkbox lines up with the field's left edge (DES-006).
          "-ml-2 inline-flex min-h-12 items-center gap-2 self-start rounded-control px-2 font-bold",
          "text-primary hover:bg-primary-tint focus-visible:focus-ring",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex size-5 items-center justify-center rounded border-2 border-primary text-xs",
            visible && "bg-primary text-on-primary",
          )}
        >
          {visible ? "✓" : ""}
        </span>
        {toggleLabel}
      </button>
    </div>
  );
}
