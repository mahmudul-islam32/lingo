"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button, Lumi } from "@/components/ui";
import { useOnlineStatus } from "@/lib/offline";
import { updatePassword, type ClientLoader } from "../email-auth";
import { finishSignIn } from "../finish-sign-in";
import { AUTH_COPY, AUTH_ERROR_MESSAGES } from "../messages";
import { useSession } from "../session-store";
import { isValidPassword } from "../validation";
import { runAccountSwitch, type AccountSwitchOutcome } from "../account-switch";
import { AccountSwitchResult, PRIMARY_LINK_CLASSES } from "./AccountSwitchResult";
import { AuthLayout } from "./AuthLayout";
import { PasswordField } from "./fields";

export interface NewPasswordScreenProps {
  load?: ClientLoader;
  /** Shows "Your password has been changed." on the next screen (a flash toast). */
  onChanged?: (message: string) => void;
}

type FieldError = "short" | "mismatch" | null;
type ResultOutcome = Extract<AccountSwitchOutcome, { kind: "saved" | "failed" | "other-account" }>;

/**
 * `/reset-password/new` (PLT-012 criteria 3–6, 8): New password and Confirm password (at
 * least 8 characters, the same twice), "Save new password". Needs the recovery session
 * from `/auth/callback`; without one (an expired or used link) it shows the expired copy
 * with "Request a new link". After saving, the learner is signed in (the same
 * `finishSignIn()` as a log-in) and goes to Learn with "Your password has been changed."
 */
export function NewPasswordScreen({ load, onChanged }: NewPasswordScreenProps) {
  const router = useRouter();
  const online = useOnlineStatus();
  const { ready, status } = useSession();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldError, setFieldError] = useState<{ password: FieldError; confirm: FieldError }>({
    password: null,
    confirm: null,
  });
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState(false);
  const [result, setResult] = useState<ResultOutcome | null>(null);
  const busy = useRef(false);
  const userId = useRef<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  if (result) {
    return (
      <AccountSwitchResult
        outcome={result}
        next="/"
        retrying={retrying}
        onRetry={() => {
          if (!userId.current || retrying) return;
          setRetrying(true);
          void runAccountSwitch(userId.current, "log-in").then((switched) => {
            setRetrying(false);
            if (switched.kind === "adopted" || switched.kind === "already-account") {
              router.replace("/");
            } else setResult(switched);
          });
        }}
      />
    );
  }
  if (changed) {
    return (
      <div className="flex flex-col items-center gap-4 pb-10 text-center">
        <Lumi pose="happy" size="md" />
        <p role="status" className="font-display text-2xl font-bold">
          {AUTH_COPY.passwordChanged}
        </p>
      </div>
    );
  }
  if (ready && status !== "signed-in") {
    return (
      <AuthLayout title={AUTH_COPY.newPasswordTitle}>
        <p role="alert" className="text-center">
          {AUTH_ERROR_MESSAGES.link_expired}
        </p>
        <Link href="/reset-password" className={PRIMARY_LINK_CLASSES}>
          {AUTH_COPY.requestNewLink}
        </Link>
      </AuthLayout>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !online) return;
    setServerError(null);
    const errors = {
      password: isValidPassword(password) ? null : ("short" as const),
      confirm: !isValidPassword(confirm)
        ? ("short" as const)
        : confirm !== password
          ? ("mismatch" as const)
          : null,
    };
    if (errors.password === null && confirm !== password) errors.confirm = "mismatch";
    setFieldError(errors);
    if (errors.password) {
      passwordRef.current?.focus();
      return;
    }
    if (errors.confirm) {
      confirmRef.current?.focus();
      return;
    }
    busy.current = true;
    setSaving(true);
    const outcome = await updatePassword(password, load ? { load } : {});
    if (outcome.kind === "error") {
      busy.current = false;
      setSaving(false);
      if (outcome.code === "session_expired" || outcome.code === "link_expired") {
        setServerError(AUTH_ERROR_MESSAGES.link_expired);
      } else {
        setServerError(
          outcome.sameAsOld ? AUTH_COPY.samePassword : AUTH_ERROR_MESSAGES[outcome.code],
        );
      }
      return;
    }
    setChanged(true);
    userId.current = outcome.session.user.id;
    const switched = await finishSignIn(outcome.session, { method: "log-in" });
    if (switched.kind === "adopted" || switched.kind === "already-account") {
      onChanged?.(AUTH_COPY.passwordChanged);
      router.replace("/");
      return;
    }
    setResult(switched);
  }

  const message = (e: FieldError) =>
    e === "short"
      ? AUTH_COPY.shortPassword
      : e === "mismatch"
        ? AUTH_COPY.passwordsDontMatch
        : null;

  return (
    <AuthLayout title={AUTH_COPY.newPasswordTitle}>
      <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
        {!online && (
          <p
            role="status"
            className="rounded-control border-2 border-border bg-surface-raised px-3 py-2 font-medium"
          >
            {AUTH_COPY.offline}
          </p>
        )}
        <PasswordField
          name="new-password"
          label={AUTH_COPY.newPassword}
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          inputRef={passwordRef}
          hint={AUTH_COPY.passwordHint}
          error={message(fieldError.password)}
        />
        <PasswordField
          name="confirm-password"
          label={AUTH_COPY.confirmPassword}
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          inputRef={confirmRef}
          toggleLabel={AUTH_COPY.showConfirmPassword}
          error={message(fieldError.confirm)}
        />
        {serverError && (
          <div
            role="alert"
            className="flex flex-col gap-1 rounded-control border-2 border-danger-border bg-danger-tint px-3 py-2 font-medium text-danger-fg"
          >
            <p>{serverError}</p>
            {serverError === AUTH_ERROR_MESSAGES.link_expired && (
              <Link href="/reset-password" className="font-bold text-primary underline">
                {AUTH_COPY.requestNewLink}
              </Link>
            )}
          </div>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          className="mt-2"
          disabled={saving || !online}
          aria-disabled={saving || !online ? true : undefined}
        >
          {saving ? AUTH_COPY.saving : AUTH_COPY.saveNewPassword}
        </Button>
      </form>
    </AuthLayout>
  );
}
