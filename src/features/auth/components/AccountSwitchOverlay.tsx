"use client";

import { useEffect, useRef } from "react";
import { Lumi } from "@/components/ui";
import { useAccountSwitchPhase } from "../account-switch";
import { AUTH_COPY } from "../messages";

/**
 * "Saving your progress…" (PLT-013 criterion 5) while the guest's data is uploaded, from
 * a sign-in screen or an automatic retry, and "Loading your progress…" during the first
 * pull after a log-in with nothing to merge (PLT-015, at most 10 s). It covers the whole app, so no lesson can be
 * started meanwhile. Mounted once by the root layout; renders nothing otherwise.
 */
export function AccountSwitchOverlay() {
  const phase = useAccountSwitchPhase();
  const ref = useRef<HTMLDivElement>(null);
  const busy = phase === "saving" || phase === "loading";
  useEffect(() => {
    if (busy) ref.current?.focus();
  }, [busy]);
  if (!busy) return null;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      data-testid="saving-progress"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-canvas px-6 text-center outline-none"
    >
      <Lumi pose="happy" size="md" />
      <p role="status" className="font-display text-2xl font-bold">
        {phase === "saving" ? AUTH_COPY.savingProgress : AUTH_COPY.loadingProgress}
      </p>
    </div>
  );
}
