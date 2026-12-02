import { VisuallyHidden } from "@/components/ui";

/** Shortens `email` in the middle (`lea.marie…@example.com`) to at most `max` characters. */
export function middleTruncate(email: string, max = 28): string {
  if (email.length <= max) return email;
  const at = email.lastIndexOf("@");
  const domain = at > 0 ? email.slice(at) : "";
  const keepDomain = domain.length <= max / 2 ? domain : "";
  const room = max - keepDomain.length - 1;
  if (keepDomain) return `${email.slice(0, room)}…${keepDomain}`;
  const head = Math.ceil(room / 2);
  return `${email.slice(0, head)}…${email.slice(email.length - (room - head))}`;
}

/**
 * An email that never overflows at 375 px (PLT-016 criterion 5, PLT-017): shortened in the
 * middle on screen, the full address in the accessible name and the tooltip.
 */
export function EmailText({ email, max }: { email: string; max?: number }) {
  const short = middleTruncate(email, max);
  if (short === email) {
    return <span className="min-w-0 [overflow-wrap:anywhere]">{email}</span>;
  }
  return (
    <span title={email} className="min-w-0 [overflow-wrap:anywhere]">
      <span aria-hidden="true">{short}</span>
      <VisuallyHidden>{email}</VisuallyHidden>
    </span>
  );
}
