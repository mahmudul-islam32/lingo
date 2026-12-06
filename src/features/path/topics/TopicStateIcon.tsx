import { CheckIcon, cn } from "@/components/ui";
import { LockIcon } from "../components/LockIcon";
import type { TopicLessonState } from "../rules";

export interface TopicStateIconProps {
  state: TopicLessonState;
  className?: string;
}

const SVG_PROPS = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  focusable: "false",
  "aria-hidden": true,
} as const;

/**
 * State icon of a topic lesson row (GAM-016 UX notes): check = Done, play = Up next, open
 * circle = Open, lock = Locked. Decorative: the row's text label carries the state, so it
 * is never shown by colour or icon alone (AC18).
 */
export function TopicStateIcon({ state, className }: TopicStateIconProps) {
  const base = cn("flex size-9 shrink-0 items-center justify-center rounded-full", className);
  switch (state) {
    case "done":
      return (
        <span data-icon="done" className={cn(base, "bg-success text-on-success")}>
          <CheckIcon size={20} strokeWidth={3} />
        </span>
      );
    case "up_next":
      return (
        <span data-icon="up-next" className={cn(base, "bg-primary text-on-primary")}>
          <svg {...SVG_PROPS} fill="currentColor">
            <path d="M8 5.5v13l10.5-6.5z" />
          </svg>
        </span>
      );
    case "open":
      return (
        <span data-icon="open" className={cn(base, "text-primary-fg")}>
          <svg {...SVG_PROPS} fill="none" stroke="currentColor" strokeWidth={2.5}>
            <circle cx="12" cy="12" r="8" />
          </svg>
        </span>
      );
    case "locked":
      return (
        <span data-icon="locked" className={cn(base, "bg-track text-fg-muted")}>
          <LockIcon size={18} />
        </span>
      );
  }
}
