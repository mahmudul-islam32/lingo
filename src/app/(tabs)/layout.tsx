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
      {/* DES-007 (a): no top padding, so every tab's 56 px header row (Learn's top bar,
          the `PageHeader` of the others) starts at y = 0 as in the v3 mock-ups. */}
      <Main className={cn("pt-0", BOTTOM_NAV_CLEARANCE_CLASS)}>
        <OnboardingGate require="onboarded">{children}</OnboardingGate>
      </Main>
      <BottomNav />
      <SaveProgressDialog />
    </>
  );
}
