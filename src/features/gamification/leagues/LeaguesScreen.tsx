"use client";

import { useId } from "react";
import { BoltIcon, PageHeader, Skeleton, StatTile, VisuallyHidden } from "@/components/ui";
import { useActiveCourseId } from "../hooks/use-active-course-id";
import { useProgressInputs, type UseProgressOptions } from "../hooks/use-user-progress";
import { weeklyXp } from "../rules/weekly-xp";
import {
  LEAGUES_HERO_TITLE,
  LEAGUES_SUBTITLE,
  LEAGUES_TITLE,
  WEEKLY_XP_LABEL,
  WEEKLY_XP_LOADING_TEXT,
} from "./copy";
import { LeagueShield } from "./LeagueShield";

export type LeaguesScreenProps = UseProgressOptions;

/** The learner's own XP this week, from saved lesson results (no other people, PD-066). */
function WeeklyXpCard(options: UseProgressOptions) {
  const { courseId, pending } = useActiveCourseId();
  const inputs = useProgressInputs(courseId, options);

  if (inputs.status === "error") return null;
  if (pending || inputs.status !== "success") {
    return (
      <div role="status" data-testid="weekly-xp-skeleton">
        <VisuallyHidden>{WEEKLY_XP_LOADING_TEXT}</VisuallyHidden>
        <Skeleton shape="rect" className="h-18 rounded-card" />
      </div>
    );
  }
  const xp = weeklyXp(inputs.results, inputs.today);
  return (
    <StatTile
      layout="inline"
      tone="gold"
      icon={<BoltIcon size={24} />}
      label={WEEKLY_XP_LABEL}
      value={xp}
    />
  );
}

/**
 * Leagues tab (GAM-012 AC10, AC11; PD-066 §6; DES-005 5.08): leagues need accounts, so this
 * is an honest "coming" state: the `PageHeader` "Leagues" (the page h1), the shield hero
 * and the learner's own weekly XP as a gold `StatTile`. No names, ranks, tiers or
 * leaderboard; no interactive element (navigation is the shell's). Self-contained: reads
 * the active course and its results through the gamification hooks.
 */
export function LeaguesScreen(options: LeaguesScreenProps) {
  const heroId = useId();
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-6" data-testid="leagues">
      <PageHeader title={LEAGUES_TITLE} />
      <section
        aria-labelledby={heroId}
        className="flex flex-col items-center gap-2.5 rounded-banner border-2 border-border bg-surface px-6 pt-8 pb-6 text-center shadow-3d-card"
      >
        <LeagueShield />
        <h2 id={heroId} className="mt-1 text-heading text-balance text-fg">
          {LEAGUES_HERO_TITLE}
        </h2>
        <p className="text-body text-fg-muted">{LEAGUES_SUBTITLE}</p>
      </section>
      <WeeklyXpCard {...options} />
    </div>
  );
}
