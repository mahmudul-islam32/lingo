import type { ReactNode } from "react";
import { cn } from "@/components/ui";
import { SaveProgressDialog } from "@/features/auth";
import { BottomNav } from "../_shell/BottomNav";
import { Main } from "../_shell/Main";
import { OfflineBanner } from "../_shell/OfflineBanner";
import { OnboardingGate } from "../_shell/OnboardingGate";
import { BOTTOM_NAV_CLEARANCE_CLASS } from "../_shell/main-landmark";

/**
 * Layout for the tabbed screens (`/` and `/profile`): scrolling `<main>` plus the fixed
 * bottom navigation. Content gets bottom padding equal to the nav + safe area, so the
 * last element is never covered. Until onboarding is complete, the gate redirects to
 * `/onboarding` (PLT-004). The offline banner (PLT-006) sits in the flow above
 * `<main>`, so it never overlaps the nav or page content. The "Save your progress"
 * dialog (PLT-013) opens here after a lesson's "Continue", never during a lesson.
 */
export default function TabsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <OfflineBanner />
      {/* DES-009: no top padding under 240 px (200 % zoom), so no space is lost. */}
      <Main className={cn(BOTTOM_NAV_CLEARANCE_CLASS, "max-[239px]:pt-0")}>
        <OnboardingGate require="onboarded">{children}</OnboardingGate>
      </Main>
      <BottomNav />
      <SaveProgressDialog />
    </>
  );
}
