"use client";

import { ListRow } from "@/components/ui";
import { IconTile, BookIcon } from "../practice/row-icons";
import { TOPICS_HREF, TOPICS_TITLE, topicsRowDescription } from "./copy";

export interface TopicsRowProps {
  /** Number of topics of the active course. */
  count: number;
}

/**
 * Practice "Life in Germany" row (GAM-016 AC1, PD-086; DES-005: a `ListRow` link to
 * `/topics` with a book icon tile, "7 topics for everyday situations" under the title).
 * Renders nothing for `count` 0 (AC2).
 */
export function TopicsRow({ count }: TopicsRowProps) {
  if (count <= 0) return null;
  return (
    <ListRow
      href={TOPICS_HREF}
      title={TOPICS_TITLE}
      description={topicsRowDescription(count)}
      leading={
        <IconTile>
          <BookIcon />
        </IconTile>
      }
    />
  );
}
