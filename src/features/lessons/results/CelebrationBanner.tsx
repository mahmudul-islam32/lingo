import { BoltIcon } from "@/components/ui";

/**
 * Bonus pill under the results heading (LES-010 AC 6; since FIX-010 only for the
 * perfect-lesson line). DES-003: a static gold-tint pill; the only celebration motion is
 * the confetti inside Lumi's box, so nothing here moves.
 *
 * The text is not a live region itself: the results screen announces it once, after the
 * heading has focus (AC 7).
 */
export function CelebrationBanner({ text }: { text: string }) {
  return (
    <div
      data-testid="celebration-banner"
      className="inline-flex max-w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-xp-soft px-3 py-1.5 text-body font-bold text-xp"
    >
      <BoltIcon size={16} className="shrink-0 text-xp-gold" />
      <p>{text}</p>
    </div>
  );
}
