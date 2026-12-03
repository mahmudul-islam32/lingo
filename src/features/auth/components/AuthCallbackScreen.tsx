"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { safeNextPath, type AuthErrorCode } from "@/contracts";
import { Lumi } from "@/components/ui";
import { exchangeCode, type ClientLoader } from "../email-auth";
import { finishSignIn } from "../finish-sign-in";
import { runAccountSwitch, type AccountSwitchOutcome } from "../account-switch";
import { AUTH_COPY, AUTH_ERROR_MESSAGES } from "../messages";
import { AccountSwitchResult, PRIMARY_LINK_CLASSES } from "./AccountSwitchResult";
import { sessionStore } from "../session-store";
import { LINK_CLASSES } from "./EmailAuthForm";

export interface AuthCallbackScreenProps {
  load?: ClientLoader;
}

interface CallbackParams {
  code: string | null;
  error: string | null;
  next: string;
  /** A password-recovery link (PLT-012). */
  recovery: boolean;
}

export function readCallbackParams(search: string): CallbackParams {
  const params = new URLSearchParams(search);
  return {
    code: params.get("code"),
    error: params.get("error") ?? params.get("error_code"),
    next: safeNextPath(params.get("next")),
    recovery: params.get("type") === "recovery",
  };
}

/**
 * `/auth/callback` (ADR-020 §3): every link back from Supabase Auth. PLT-010 handles the
 * email confirmation: `?code=…` is exchanged for a session, `finishSignIn()` runs and the
 * learner goes to `next` (same-origin paths only) or `/`. An `?error=…` or a failed
 * exchange shows the `link_expired` copy with a way back. The code is exchanged once,
 * also under Strict Mode's double effects.
 */
export function AuthCallbackScreen({ load }: AuthCallbackScreenProps) {
  const router = useRouter();
  const started = useRef(false);
  const [failure, setFailure] = useState<AuthErrorCode | null>(null);
  const [recoveryLink, setRecoveryLink] = useState(false);
  const [result, setResult] = useState<{
    outcome: Extract<AccountSwitchOutcome, { kind: "saved" | "failed" | "other-account" }>;
    userId: string;
    next: string;
  } | null>(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const { code, error, next, recovery } = readCallbackParams(window.location.search);
    void (async () => {
      setRecoveryLink(recovery);
      if (error || !code) {
        setFailure("link_expired");
        return;
      }
      const outcome = await exchangeCode(code, load ? { load } : {});
      if (outcome.kind === "error") {
        setFailure(outcome.code === "network" ? "network" : "link_expired");
        return;
      }
      if (recovery) {
        // PLT-012: the session is the recovery session; the new password comes first.
        sessionStore.getState().setSession(outcome.session);
        router.replace("/reset-password/new");
        return;
      }
      // A confirmation link finishes a sign-up (PLT-013: the guest's progress is saved).
      const switched = await finishSignIn(outcome.session, { method: "sign-up" });
      if (switched.kind === "adopted" || switched.kind === "already-account") {
        router.replace(next);
        return;
      }
      setResult({ outcome: switched, userId: outcome.session.user.id, next });
    })();
  }, [load, router]);

  if (result) {
    return (
      <AccountSwitchResult
        outcome={result.outcome}
        next={result.next}
        retrying={retrying}
        onRetry={() => {
          if (retrying) return;
          setRetrying(true);
          void runAccountSwitch(result.userId, "sign-up").then((switched) => {
            setRetrying(false);
            if (switched.kind === "adopted" || switched.kind === "already-account") {
              router.replace(result.next);
            } else setResult({ ...result, outcome: switched });
          });
        }}
      />
    );
  }

  if (failure) {
    return (
      <div className="flex flex-col items-center gap-4 pb-10 text-center">
        <Lumi pose="ember" size="md" />
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.02em]">
          {failure === "network" ? "No connection" : "Link expired"}
        </h1>
        <p role="alert">{AUTH_ERROR_MESSAGES[failure]}</p>
        {recoveryLink ? (
          <Link href="/reset-password" className={PRIMARY_LINK_CLASSES}>
            {AUTH_COPY.requestNewLink}
          </Link>
        ) : (
          <Link href="/log-in" className={LINK_CLASSES}>
            {AUTH_COPY.logIn}
          </Link>
        )}
        <Link href="/" className={LINK_CLASSES}>
          {AUTH_COPY.backToLearn}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 pb-10 text-center">
      <Lumi pose="happy" size="md" />
      <p role="status" className="font-display text-2xl font-bold">
        {AUTH_COPY.signingIn}
      </p>
    </div>
  );
}
