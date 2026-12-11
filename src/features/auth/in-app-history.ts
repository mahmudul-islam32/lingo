"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/*
 * DES-006 / CON-006 5.2 / PD-101 #4: the auth screens' "Close" returns to the previous
 * in-app page, or to Learn when there is none (a fresh load, e.g. an email link). The app
 * records each client-side route it shows; a full page load starts over.
 */
let current: string | null = null;
let previous: string | null = null;

/** Records `path` as the page now shown (a repeat of the same path is ignored). */
export function recordInAppPath(path: string): void {
  if (path === current) return;
  previous = current;
  current = path;
}

/** True when this page was reached from another page of the app in this load. */
export function hasPreviousInAppPage(): boolean {
  return previous !== null;
}

/** Test helper: forget the recorded pages. */
export function resetInAppHistory(): void {
  current = null;
  previous = null;
}

/** Mount once in the root layout: records every route change. Renders nothing. */
export function InAppHistoryTracker(): null {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname) recordInAppPath(pathname);
  }, [pathname]);
  return null;
}
