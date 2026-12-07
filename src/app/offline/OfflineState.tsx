"use client";

import { EmptyState } from "@/components/ui";

export const OFFLINE_TITLE = "You're offline";
export const OFFLINE_BODY =
  "Check your connection and try again. Lessons you've opened before still work.";
export const TRY_AGAIN = "Try again";

const reloadPage = () => window.location.reload();

/**
 * The offline fallback's content (DES-005): ember Lumi, the page `h1` and "Try again",
 * which reloads the current URL: if the network is back, the learner lands where they
 * wanted. A client component because the action is a click handler.
 */
export function OfflineState({ reload = reloadPage }: { reload?: () => void }) {
  return (
    <EmptyState
      headingLevel={1}
      pose="ember"
      title={OFFLINE_TITLE}
      body={OFFLINE_BODY}
      action={{ label: TRY_AGAIN, onClick: () => reload() }}
    />
  );
}
