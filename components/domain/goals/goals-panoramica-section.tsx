"use client";

/** Section «I tuoi obiettivi» of the Panoramica: the goals closest to their target, with the link to all of them. */

import { TargetIcon } from "lucide-react";
import { OVERVIEW_GOALS } from "@/lib/goals/constants";
import type { GoalView, GoalsView } from "@/lib/goals/view";
import { useLocalization } from "@/lib/localization/provider";
import { cn } from "@/lib/utils";
import type { GoalFormatters } from "./goal-format";
import { GoalRow } from "./goal-row";
import { GoalSectionHeading } from "./goal-section-heading";

export interface GoalsPanoramicaSectionProps {
  view: GoalsView;
  fmt: GoalFormatters;
  href?: string;
  onLinkClick?: () => void;
  className?: string;
}

/** Open goals closest to their target: first who gets there sooner, then who is further along. */
export function closestGoals(goals: GoalView[], limit = OVERVIEW_GOALS): GoalView[] {
  return goals
    .filter((g) => g.status !== "raggiunto")
    .sort((a, b) => (a.monthsToGo ?? Infinity) - (b.monthsToGo ?? Infinity) || b.progress - a.progress)
    .slice(0, limit);
}

export function GoalsPanoramicaSection({ view, fmt, href = "/analitiche/obiettivi", onLinkClick, className }: GoalsPanoramicaSectionProps) {
  const { t: tr } = useLocalization();
  const shown = closestGoals(view.goals);
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="overview-goals" className={cn("flex flex-col gap-1", className)}>
      <GoalSectionHeading id="overview-goals" icon={TargetIcon} title={tr("I tuoi obiettivi")} color="var(--swatch-amber)" href={href} linkLabel={tr("Tutti")} onLinkClick={onLinkClick} />
      <ul>
        {shown.map((goal) => (
          <GoalRow key={goal.id} goal={goal} fmt={fmt} href={`${href}/${goal.id}`} compact />
        ))}
      </ul>
    </section>
  );
}
