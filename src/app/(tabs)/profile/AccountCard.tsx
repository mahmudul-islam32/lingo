"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, CheckIcon, Lumi, Skeleton } from "@/components/ui";
import { EmailText, logInHref, useSession } from "@/features/auth";
import { useGuestProfile } from "@/features/profile";
import { accountsEnabled } from "@/lib/supabase";
import { useSyncStatus } from "@/lib/sync";
import { syncLine, type SyncLine } from "./account-card-state";

export const SAVE_TITLE = "Save your progress";
export const SAVE_TEXT = "Create an account to keep your XP, streak and goal date on every device.";
export const CREATE_ACCOUNT = "Create account";
export const LOG_IN = "Log in";
export const TRY_NOW = "Try now";

const CARD =
  "flex flex-col gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-3d-card";
const PRIMARY_LINK =
  "inline-flex min-h-12 w-full items-center justify-center rounded-control bg-primary px-5 font-bold " +
  "text-on-primary shadow-3d-primary hover:bg-primary-hover active:translate-y-0.5 " +
  "active:shadow-3d-primary-pressed focus-visible:focus-ring";
const TEXT_LINK =
  "inline-flex min-h-12 items-center justify-center rounded-control px-3 font-bold text-primary " +
  "underline-offset-4 hover:underline focus-visible:focus-ring";

/**
 * Profile's account card (PLT-016), under the stat tiles. Nothing with accounts disabled.
 * A guest gets "Save your progress" with Create account and Log in; an account device
 * "Signed in as <email>" and one sync line, a polite live region whose text only changes
 * on a real change. The state is never shown by colour alone (text plus icon).
 */
export function AccountCard() {
  if (!accountsEnabled()) return null;
  return <AccountCardBody />;
}

function AccountCardBody() {
  const identity = useGuestProfile((s) => s.identity);
  const session = useSession();
  const sync = useSyncStatus();

  if (!identity || !session.ready) {
    return (
      <div className={CARD} data-testid="account-card">
        <Skeleton shape="text" className="h-5 w-3/4" />
      </div>
    );
  }

  if (identity.kind === "guest") {
    return (
      <section aria-labelledby="account-card-title" className={CARD} data-testid="account-card">
        <div className="flex items-start gap-3">
          <Lumi pose="happy" size="sm" />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="account-card-title" className="font-display text-lg font-extrabold">
              {SAVE_TITLE}
            </h2>
            <p className="text-fg-muted">{SAVE_TEXT}</p>
          </div>
        </div>
        <Link href="/sign-up" className={PRIMARY_LINK}>
          {CREATE_ACCOUNT}
        </Link>
        <Link href="/log-in" className={`${TEXT_LINK} self-center`}>
          {LOG_IN}
        </Link>
      </section>
    );
  }

  const email = session.user?.email ?? null;
  const loading = !sync.metaLoaded;
  const line = syncLine(session.status, sync);
  return (
    <section aria-label="Account" className={CARD} data-testid="account-card">
      <p className="min-w-0 font-bold" data-testid="signed-in-as">
        {email ? (
          <>
            Signed in as <EmailText email={email} />
          </>
        ) : (
          "Signed in"
        )}
      </p>
      {loading ? (
        <Skeleton shape="text" className="h-5 w-2/3" />
      ) : (
        <SyncLineView line={line} onTryNow={sync.syncNow} />
      )}
    </section>
  );
}

function SyncLineView({ line, onTryNow }: { line: SyncLine; onTryNow: () => Promise<void> }) {
  const [trying, setTrying] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <p
        role="status"
        aria-live="polite"
        data-testid="sync-line"
        data-state={line.kind}
        className="flex items-start gap-2 text-fg-muted"
      >
        <LineIcon kind={line.kind} />
        <span>{line.text}</span>
      </p>
      {line.kind === "paused" && (
        <Button
          variant="secondary"
          className="self-start"
          loading={trying}
          loadingLabel="Trying…"
          onClick={() => {
            if (trying) return;
            setTrying(true);
            void onTryNow().finally(() => setTrying(false));
          }}
        >
          {TRY_NOW}
        </Button>
      )}
      {line.kind === "expired" && (
        <Link href={logInHref("/profile")} className={`${PRIMARY_LINK} self-stretch`}>
          {LOG_IN}
        </Link>
      )}
    </div>
  );
}

function LineIcon({ kind }: { kind: SyncLine["kind"] }) {
  if (kind === "saved") return <CheckIcon className="mt-0.5 shrink-0 text-success" />;
  if (kind === "offline") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="mt-0.5 size-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      >
        <path d="M3 3l18 18M7 18h10a4 4 0 0 0 1.6-7.7A6 6 0 0 0 8.2 6.6M5.3 9.4A4.5 4.5 0 0 0 7 18" />
      </svg>
    );
  }
  return null;
}
