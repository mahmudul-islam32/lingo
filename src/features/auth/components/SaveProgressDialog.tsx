"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button, CloseIcon, Dialog, IconButton, Lumi } from "@/components/ui";
import { useOnlineStatus } from "@/lib/offline";
import { AUTH_COPY } from "../messages";
import { closeSaveProgressPrompt, useSaveProgressPromptOpen } from "../save-progress-prompt";
import { PRIMARY_LINK_CLASSES } from "./AccountSwitchResult";

/**
 * The "Save your progress" dialog (PLT-013 criteria 1, 2 and 12), mounted on the tabs.
 * Opens when `offerSaveProgress()` marked it after a lesson. "Not now", Esc and the close
 * button dismiss it and return focus. Closes by itself if the device goes offline.
 */
export function SaveProgressDialog() {
  const open = useSaveProgressPromptOpen();
  const online = useOnlineStatus();
  const createRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (open && !online) closeSaveProgressPrompt();
  }, [open, online]);
  return (
    <Dialog
      open={open && online}
      onClose={closeSaveProgressPrompt}
      // DES-009 9.15: Lumi in a 64 px tint circle above the title (decorative, so the
      // dialog's name stays the title text).
      title={
        <span className="flex flex-col items-start gap-3">
          <span
            aria-hidden="true"
            data-testid="save-progress-lumi"
            className="flex size-16 items-center justify-center rounded-full bg-primary-tint"
          >
            <Lumi pose="happy" size="sm" />
          </span>
          <span>{AUTH_COPY.savePromptTitle}</span>
        </span>
      }
      description={AUTH_COPY.savePromptText}
      initialFocusRef={createRef}
      actions={
        <>
          <Button variant="secondary" size="lg" fullWidth onClick={closeSaveProgressPrompt}>
            {AUTH_COPY.notNow}
          </Button>
          <Link
            ref={createRef}
            href="/sign-up"
            onClick={closeSaveProgressPrompt}
            className={PRIMARY_LINK_CLASSES}
          >
            {AUTH_COPY.createAccount}
          </Link>
        </>
      }
    >
      <IconButton
        label={AUTH_COPY.close}
        icon={<CloseIcon />}
        size="lg"
        className="absolute top-2 right-2"
        onClick={closeSaveProgressPrompt}
      />
    </Dialog>
  );
}
