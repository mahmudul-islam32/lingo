import type { ComponentType } from "react";
import { HomeIcon, TargetIcon, TrophyIcon, UserIcon, type IconProps } from "@/components/ui";

export interface NavItem {
  href: string;
  label: string;
  Icon: ComponentType<IconProps>;
}

export const LEARN_PATH = "/";
export const PRACTICE_PATH = "/practice";
export const LEAGUES_PATH = "/leagues";
export const PROFILE_PATH = "/profile";
/** Life in Germany topics (GAM-016, PD-086): a screen of the Practice tab, not a tab. */
export const TOPICS_PATH = "/topics";
/** Review session (PLT-029): its empty state shows the nav with Practice active (DES-005). */
export const REVIEW_PATH = "/review";

/** PD-066 §4: the 4-tab bottom nav of design v2, in this order. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: LEARN_PATH, label: "Learn", Icon: HomeIcon },
  { href: PRACTICE_PATH, label: "Practice", Icon: TargetIcon },
  { href: LEAGUES_PATH, label: "Leagues", Icon: TrophyIcon },
  { href: PROFILE_PATH, label: "Profile", Icon: UserIcon },
];

/** Screens outside a tab's own path that still belong to it (its tab stays active). */
const TAB_SCREENS: Readonly<Record<string, readonly string[]>> = {
  [PRACTICE_PATH]: [TOPICS_PATH, REVIEW_PATH],
};

function matches(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * `/` matches only itself; other tabs also match their sub-routes (`/profile/settings`)
 * and the screens they own: Practice is active on `/topics` (GAM-016 AC 16) and `/review`.
 */
export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return [href, ...(TAB_SCREENS[href] ?? [])].some((path) => matches(pathname, path));
}
