"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Lumi } from "@/components/ui";
import { useAccountSwitchPhase } from "../account-switch";
import { AUTH_COPY } from "../messages";

const subscribeNothing = () => () => {};

/**
 * Makes every child of `<body>` except `keep` inert (FIX-018 AC 1): out of the tab order
 * and the accessibility tree. Returns the undo, which restores each element's own state.
 */
function inertEverythingBut(keep: HTMLElement): () => void {
  const changed: HTMLElement[] = [];
  for (const el of Array.from(document.body.children)) {
    if (!(el instanceof HTMLElement) || el === keep || el.contains(keep) || el.inert) continue;
    el.inert = true;
    el.setAttribute("inert", "");
    changed.push(el);
  }
  return () => {
    for (const el of changed) {
      el.inert = false;
      el.removeAttribute("inert");
    }
  };
}

/** The page's main heading, focusable for the move back (FIX-018 AC 2). */
function focusMainHeading(): void {
  const heading = document.querySelector<HTMLElement>("main h1");
  if (!heading) return;
  if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
  heading.focus();
}

/**
 * "Saving your progress…" (PLT-013 criterion 5) while the guest's data is uploaded, from
 * a sign-in screen or an automatic retry, and "Loading your progress…" during the first
 * pull after a log-in with nothing to merge (PLT-015, at most 10 s). It covers the whole
 * app in a portal on `<body>`; everything else is `inert` meanwhile and Tab never leaves
 * it (FIX-018), so no lesson can be started with a mouse or a keyboard. When it closes,
 * focus goes to the page's main heading. Mounted once by the root layout; renders nothing
 * otherwise (and never with accounts disabled: the phase stays `idle`).
 */
export function AccountSwitchOverlay() {
  const phase = useAccountSwitchPhase();
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const busy = phase === "saving" || phase === "loading";

  useEffect(() => {
    const overlay = ref.current;
    if (!busy || !overlay) return;
    overlay.focus();
    const undo = inertEverythingBut(overlay);
    // Belt and braces where `inert` isn't supported: Tab stays on the overlay.
    const trapTab = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      overlay.focus();
    };
    document.addEventListener("keydown", trapTab, true);
    return () => {
      document.removeEventListener("keydown", trapTab, true);
      undo();
      focusMainHeading();
    };
  }, [busy, mounted]);

  if (!busy || !mounted) return null;
  return createPortal(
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
    </div>,
    document.body,
  );
}
