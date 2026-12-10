"use client";

import { usePathname } from "next/navigation";
import { NavTab, cn } from "@/components/ui";
import { BOTTOM_NAV_HEIGHT_CLASS } from "./main-landmark";
import { NAV_ITEMS, isActivePath } from "./nav-items";

/**
 * Fixed bottom tab bar (PLT-001, redesign v2 PLT-026): Learn, Practice, Leagues, Profile.
 * Each tab is a `NavTab` (icon over label). The active tab is indigo with
 * `aria-current="page"` and an indicator bar, so it is not marked by colour alone;
 * inactive tabs are muted grey.
 */
/*
 * DES-009 (WCAG 1.4.10): tabs share the bar (`min-w-0` overrides NavTab's `min-w-16`, which
 * needs 256 px). At 200 % zoom (188 CSS px) a tab is 47 px wide: still a 44 px target, but
 * "Leagues" (50 px) no longer fits, so below 240 px the label (NavTab's second span) is
 * visually hidden and stays the link's name. At 375 px labels are visible as before.
 */
const TAB_CLASS =
  "w-full min-w-0 px-0.5 min-[360px]:px-2 max-[239px]:[&>span:nth-child(2)]:sr-only";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul
        className={cn(
          "mx-auto flex w-full max-w-md px-0 min-[360px]:px-2",
          BOTTOM_NAV_HEIGHT_CLASS,
        )}
      >
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActivePath(pathname, href);
          return (
            <li key={href} className="flex min-w-0 flex-1 items-center justify-center">
              <NavTab
                href={href}
                label={label}
                active={active}
                icon={<Icon size={26} />}
                className={TAB_CLASS}
              />
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
