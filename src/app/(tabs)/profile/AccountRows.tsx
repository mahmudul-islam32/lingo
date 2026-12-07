"use client";

import { useId, useRef, useState } from "react";
import { Button, Dialog, ListGroup } from "@/components/ui";
import { EmailText, logOut, prepareLogOut, useSession, type Unsynced } from "@/features/auth";
import { SettingsRow, useGuestProfile } from "@/features/profile";
import { accountsEnabled } from "@/lib/supabase";

export const ACCOUNT_HEADING = "Account";
export const EMAIL_LABEL = "Email";
export const LOG_OUT = "Log out";
export const LOG_OUT_SAVING = "Saving your progress…";
export const LOG_OUT_TITLE = "Log out on this device?";
export const LOG_OUT_SAFE = "Your progress is saved to your account. This device will start fresh.";
export const STAY_LOGGED_IN = "Stay logged in";
export const LOG_OUT_ANYWAY = "Log out anyway";
export const CANCEL = "Cancel";

/** "<n> results haven't been saved…" (PLT-017 criterion 4); other unsynced changes too. */
export function unsyncedWarning({ results }: Unsynced): string {
  if (results === 0) {
    return "Some changes haven't been saved to your account yet. If you log out now, they'll be lost.";
  }
  if (results === 1) {
    return "1 result hasn't been saved to your account yet. If you log out now, it'll be lost.";
  }
  return `${results} results haven't been saved to your account yet. If you log out now, they'll be lost.`;
}

type Phase = "idle" | "syncing" | "confirm" | "warn" | "leaving";

/**
 * The Account group of Profile (PLT-017 criteria 1–6; DES-007 `ListGroup`): the read-only
 * Email row and Log out. Only for an account device with accounts enabled; a guest sees neither.
 * Log out first syncs (at most 10 s), then asks: a calm confirmation when everything is
 * saved, or a warning with the number of unsaved results ("Stay logged in" is the
 * default). Offline, logging out is still allowed.
 */
export function AccountRows() {
  const identity = useGuestProfile((s) => s.identity);
  if (!accountsEnabled() || identity?.kind !== "account") return null;
  return <AccountGroup />;
}

function AccountGroup() {
  const { user } = useSession();
  const emailId = useId();
  const logOutId = useId();
  const [phase, setPhase] = useState<Phase>("idle");
  const [unsynced, setUnsynced] = useState<Unsynced>({ results: 0, total: 0 });
  const logOutRef = useRef<HTMLButtonElement>(null);
  const stayRef = useRef<HTMLButtonElement>(null);

  async function start() {
    if (phase !== "idle") return;
    setPhase("syncing");
    const left = await prepareLogOut();
    setUnsynced(left);
    setPhase(left.total > 0 ? "warn" : "confirm");
  }

  function leave() {
    setPhase("leaving");
    void logOut();
  }

  const close = () => {
    if (phase !== "leaving") setPhase("idle");
  };
  const open = phase === "confirm" || phase === "warn" || phase === "leaving";
  const warn = phase === "warn" || (phase === "leaving" && unsynced.total > 0);

  return (
    <div data-testid="account-rows">
      <ListGroup label={ACCOUNT_HEADING}>
        <SettingsRow
          label={EMAIL_LABEL}
          labelId={emailId}
          value={user?.email ? <EmailText email={user.email} /> : "—"}
          valueTestId="account-email"
          control={null}
        />
        <SettingsRow
          label={LOG_OUT}
          labelId={logOutId}
          control={
            <Button
              ref={logOutRef}
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={() => void start()}
              aria-disabled={phase !== "idle" ? true : undefined}
            >
              {phase === "syncing" ? LOG_OUT_SAVING : LOG_OUT}
            </Button>
          }
        />
      </ListGroup>
      <Dialog
        open={open}
        onClose={close}
        role={warn ? "alertdialog" : "dialog"}
        title={LOG_OUT_TITLE}
        description={warn ? unsyncedWarning(unsynced) : LOG_OUT_SAFE}
        returnFocusRef={logOutRef}
        {...(warn ? { initialFocusRef: stayRef } : {})}
        closeOnBackdrop={phase !== "leaving"}
        actions={
          warn ? (
            <>
              <Button
                variant="danger"
                size="lg"
                fullWidth
                onClick={leave}
                loading={phase === "leaving"}
              >
                {LOG_OUT_ANYWAY}
              </Button>
              <Button ref={stayRef} variant="primary" size="lg" fullWidth onClick={close}>
                {STAY_LOGGED_IN}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="lg" fullWidth onClick={close}>
                {CANCEL}
              </Button>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={leave}
                loading={phase === "leaving"}
              >
                {LOG_OUT}
              </Button>
            </>
          )
        }
      />
    </div>
  );
}
