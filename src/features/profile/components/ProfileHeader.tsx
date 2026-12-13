import { Lumi, cn } from "@/components/ui";

export interface ProfileHeaderProps {
  /** The chosen name, or "Guest". */
  name: string;
  /** Up to two initials; `null` for a guest without a name (Lumi is shown instead). */
  initials: string | null;
  /** "Learning German · Joined November 2026" (parts omitted when unknown). */
  subtitle: string;
}

/**
 * Profile identity row (DES-007, under the "Profile" `PageHeader`): a 64 px avatar
 * (initials in `primary-fg` on `primary-soft`, or Lumi `happy` on `glow-100` for a guest
 * without a name), the name in `text-heading` and the course and join date in `fg-muted`.
 */
export function ProfileHeader({ name, initials, subtitle }: ProfileHeaderProps) {
  return (
    <div className="flex items-center gap-4" data-testid="profile-header">
      <span
        aria-hidden="true"
        data-testid="profile-avatar"
        className={cn(
          "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full",
          initials ? "bg-primary-soft font-display text-heading text-primary-fg" : "bg-glow-100",
        )}
      >
        {initials ?? <Lumi pose="happy" size="sm" />}
      </span>
      {/* FIX-020: both lines may break inside a long word at 200 % zoom (narrow column). */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-heading break-words text-fg" data-testid="profile-name">
          {name}
        </p>
        {subtitle && (
          <p className="text-body break-words text-fg-muted" data-testid="profile-subtitle">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
