"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { CloseIcon, IconButton, PageHeader } from "@/components/ui";
import { hasPreviousInAppPage } from "../in-app-history";
import { AUTH_COPY } from "../messages";

export interface AuthLayoutProps {
  title: string;
  headingId?: string;
  children: ReactNode;
}

/** "Close": back to the previous in-app page, else Learn (CON-006 5.2, PD-101 #4). */
export function useCloseAuth(): () => void {
  const router = useRouter();
  return () => {
    if (hasPreviousInAppPage()) router.back();
    else router.replace("/");
  };
}

/**
 * Shared layout of the auth screens (DES-006): a `PageHeader` with the screen's only `h1`
 * (left-aligned `text-title`) and a 44 × 44 "Close" button in the trailing slot, then one
 * column with 16 px between blocks. The page scrolls normally, so the submit button stays
 * reachable with the on-screen keyboard open.
 */
export function AuthLayout({ title, headingId, children }: AuthLayoutProps) {
  const close = useCloseAuth();
  return (
    <div className="-mt-6 flex flex-col gap-4 pb-10">
      <PageHeader
        title={title}
        size="tab"
        {...(headingId ? { titleId: headingId } : {})}
        trailing={
          <IconButton
            label={AUTH_COPY.close}
            icon={<CloseIcon size={24} />}
            onClick={close}
            className="-mr-2 text-fg"
          />
        }
      />
      {children}
    </div>
  );
}
