"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { useOnlineStatus } from "@/lib/offline";
import { requestPasswordReset, type ClientLoader } from "../email-auth";
import { AUTH_COPY, AUTH_ERROR_MESSAGES, resetSentText } from "../messages";
import { isValidEmail } from "../validation";
import { AuthLayout } from "./AuthLayout";
import { LINK_CLASSES } from "./EmailAuthForm";
import { TextField } from "./fields";

export interface ResetPasswordScreenProps {
  load?: ClientLoader;
}

/**
 * `/reset-password` (PLT-012 criteria 2 and 6): Email and "Send reset link". After
 * sending it always shows the same message, so it never reveals whether an account
 * exists. Offline the button is disabled; a rate limit has its own message.
 */
export function ResetPasswordScreen({ load }: ResetPasswordScreenProps) {
  const online = useOnlineStatus();
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState<"rate_limited" | "network" | null>(null);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (sentTo) sentRef.current?.focus();
  }, [sentTo]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !online) return;
    setError(null);
    if (!isValidEmail(email)) {
      setInvalid(true);
      emailRef.current?.focus();
      return;
    }
    setInvalid(false);
    busy.current = true;
    setSending(true);
    const outcome = await requestPasswordReset(email, load ? { load } : {});
    busy.current = false;
    setSending(false);
    if (outcome.kind === "sent") setSentTo(email.trim());
    else setError(outcome.code);
  }

  if (sentTo) {
    return (
      <AuthLayout title={AUTH_COPY.resetTitle}>
        <div role="status" className="flex flex-col items-center gap-4 text-center">
          <h2
            ref={sentRef}
            tabIndex={-1}
            className="font-display text-xl font-bold outline-none [overflow-wrap:anywhere]"
          >
            {resetSentText(sentTo)}
          </h2>
        </div>
        <Link href="/log-in" className={`${LINK_CLASSES} self-center`}>
          {AUTH_COPY.backToLogIn}
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={AUTH_COPY.resetTitle}>
      <p className="text-fg-muted">{AUTH_COPY.resetIntro}</p>
      <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
        {!online && (
          <p
            role="status"
            className="rounded-control border-2 border-border bg-surface-raised px-3 py-2 font-medium"
          >
            {AUTH_COPY.offline}
          </p>
        )}
        <TextField
          name="email"
          label={AUTH_COPY.email}
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          inputRef={emailRef}
          error={invalid ? AUTH_COPY.invalidEmail : null}
        />
        {error && (
          <p
            role="alert"
            className="rounded-control border-2 border-danger-border bg-danger-tint px-3 py-2 font-medium text-danger-fg"
          >
            {AUTH_ERROR_MESSAGES[error]}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          className="mt-2"
          disabled={sending || !online}
          aria-disabled={sending || !online ? true : undefined}
        >
          {sending ? AUTH_COPY.sending : AUTH_COPY.sendLink}
        </Button>
      </form>
      <Link href="/log-in" className={`${LINK_CLASSES} self-center`}>
        {AUTH_COPY.backToLogIn}
      </Link>
    </AuthLayout>
  );
}
