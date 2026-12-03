"use client";

import { Lumi } from "@/components/ui";
import { accountsEnabled } from "@/lib/supabase";
import { useFirstPullPending } from "@/lib/sync";

export const LOADING_PROGRESS = "Loading your progress…";

/**
 * PLT-015 UX notes: while an account device runs its first pull, Learn says so (with
 * Lumi) until it finishes or fails, at most 10 s; then the local data stays and Profile's
 * sync line explains (PLT-016). Renders nothing otherwise (and always without accounts).
 */
export function FirstPullStatus() {
  return accountsEnabled() ? <FirstPullLiveRegion /> : null;
}

function FirstPullLiveRegion() {
  const pending = useFirstPullPending();
  return (
    <div role="status" data-testid="first-pull">
      {pending && (
        <div className="flex items-center gap-3 rounded-card border-2 border-border bg-surface px-4 py-3 shadow-3d-card">
          <Lumi pose="happy" size="sm" />
          <p className="font-bold">{LOADING_PROGRESS}</p>
        </div>
      )}
    </div>
  );
}
