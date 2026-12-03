"use client";

import { useEffect } from "react";
import { accountsEnabled } from "@/lib/supabase";
import { LOGOUT_CHANNEL, readDeviceGeneration } from "./log-out";

/**
 * After a log-out in this or another tab (PLT-017 criterion 5) no page keeps showing the
 * previous account's data: another open tab reloads at once, and a page restored from the
 * back-forward cache reloads when the device was reset meanwhile. No-op without accounts.
 */
export function DeviceResetWatcher() {
  useEffect(() => {
    if (!accountsEnabled()) return;
    const generation = readDeviceGeneration();
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && readDeviceGeneration() !== generation) window.location.reload();
    };
    window.addEventListener("pageshow", onPageShow);
    const channel =
      typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(LOGOUT_CHANNEL);
    const onMessage = (event: MessageEvent) => {
      if ((event.data as { type?: string } | null)?.type === "logged-out") {
        window.location.replace("/onboarding");
      }
    };
    channel?.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      channel?.removeEventListener("message", onMessage);
      channel?.close();
    };
  }, []);
  return null;
}
