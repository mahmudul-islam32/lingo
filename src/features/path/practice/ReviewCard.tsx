"use client";

import { ListRow, Skeleton, VisuallyHidden } from "@/components/ui";
import type { ReviewQueue } from "@/features/gamification";
import {
  REVIEW_CARD_TITLE,
  REVIEW_CAUGHT_UP_TEXT,
  REVIEW_HREF,
  REVIEW_LOADING_TEXT,
  reviewDueText,
} from "./copy";
import { IconTile, RefreshIcon } from "./row-icons";

export interface ReviewRowProps {
  /** From `useReviewQueue`. */
  queue: Pick<ReviewQueue, "status" | "dueCount" | "eligibleCount">;
}

/** Whether the Review row shows at all: not on a read error, not without review history. */
export function hasReviewRow(queue: ReviewRowProps["queue"]): boolean {
  return queue.status === "loading" || (queue.status === "success" && queue.eligibleCount > 0);
}

/**
 * Practice "Review" row (GAM-015, restyled in DES-005): one `ListRow` link to `/review`,
 * "3 to review" or "All caught up" under the title, a refresh icon tile. Never checks
 * hearts and has no daily cap (PD-065, PD-071 §2). Renders nothing on a read error or
 * without review history (a new learner: Practice shows its empty state instead), and a
 * row-sized skeleton while loading.
 */
export function ReviewRow({ queue }: ReviewRowProps) {
  if (!hasReviewRow(queue)) return null;
  if (queue.status === "loading") {
    return (
      <li aria-busy="true" data-testid="review-row" className="flex min-h-18 items-center px-4">
        <VisuallyHidden>{REVIEW_LOADING_TEXT}</VisuallyHidden>
        <Skeleton shape="rect" className="h-10 w-full rounded-chip" />
      </li>
    );
  }
  const due = queue.dueCount >= 1;
  return (
    <ListRow
      href={REVIEW_HREF}
      title={REVIEW_CARD_TITLE}
      description={due ? reviewDueText(queue.dueCount) : REVIEW_CAUGHT_UP_TEXT}
      leading={
        <IconTile>
          <RefreshIcon />
        </IconTile>
      }
    />
  );
}
