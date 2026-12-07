import type { Metadata } from "next";
import { Main } from "../_shell/Main";
import { WordmarkHeader } from "../_shell/WordmarkHeader";
import { OfflineState } from "./OfflineState";

export const metadata: Metadata = { title: "Offline" };

/** Prerendered at build time so the service worker can precache it. */
export const dynamic = "force-static";

/**
 * Offline fallback (PLT-002 criterion 7; DES-005). The service worker serves this page for
 * any navigation that isn't cached while the network is down. Outside the `(tabs)` group,
 * so no bottom navigation (its links might not be cached either), and the wordmark is
 * plain text for the same reason.
 */
export default function OfflinePage() {
  return (
    <Main className="pt-0 pb-6">
      <WordmarkHeader />
      <OfflineState />
    </Main>
  );
}
