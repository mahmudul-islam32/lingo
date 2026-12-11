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

/** Eye (password hidden: "show"). Decorative; the button carries the name. */
function EyeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** Eye struck through (password shown). */
function EyeOffIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.7 3.6" />
      <path d="M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

/**
 * Password input with a trailing eye button inside the field (DES-006, CON-006 5.4/5.5):
 * 44 × 44, one constant name ("Show password", or `toggleLabel` for a second field) with
 * `aria-pressed` for the state (PD-101 #3), `aria-controls` = the input. The input is the
 * shared `TextField`, so it has the same 3:1 outline as the email field.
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
    <div className="relative">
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
        // Room for the eye button, so the text never runs under it.
        className="pr-13"
      />
      <button
        type="button"
        aria-label={toggleLabel}
        title={toggleLabel}
        aria-pressed={visible}
        aria-controls={id}
        disabled={disabled}
        onClick={() => setVisible((v) => !v)}
        className={cn(
          // Centred on the 48 px input: label line + 6 px gap + 2 px.
          "absolute top-[calc(var(--text-body--line-height)+0.5rem)] right-0.5",
          "inline-flex size-11 items-center justify-center rounded-chip text-fg-muted",
          "hover:bg-primary-tint hover:text-fg focus-visible:focus-ring",
          "disabled:cursor-not-allowed disabled:opacity-60",
        )}
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}
