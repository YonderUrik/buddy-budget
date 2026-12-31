/**
 * Sections the user can show in the Panoramica with «Personalizza», under the net worth chart (which always stays).
 * Pure: the registry, the default page and the list operations shared by the page, the panel and the API.
 */

export const OVERVIEW_SECTION_IDS = ["month", "investments", "accounts", "dues", "goals", "budget", "fire", "composition", "holdings", "watchlist"] as const;

export type OverviewSectionId = (typeof OVERVIEW_SECTION_IDS)[number];

export interface OverviewSectionInfo {
  /** Italian source text, translated by the UI. */
  name: string;
  description: string;
  /** A tall section fills the column beside the chart on its own; two short ones share it. */
  tall: boolean;
}

export const OVERVIEW_SECTIONS: Record<OverviewSectionId, OverviewSectionInfo> = {
  month: { name: "Questo mese", description: "Quanto hai speso e la media", tall: true },
  investments: { name: "Investimenti", description: "I tuoi broker e il rendimento", tall: false },
  accounts: { name: "Conti", description: "I saldi dei tuoi conti", tall: false },
  dues: { name: "Prossime rate", description: "Cosa devi pagare e quando", tall: false },
  goals: { name: "I tuoi obiettivi", description: "Quanto manca a ognuno", tall: true },
  budget: { name: "Budget", description: "Quanto puoi ancora spendere", tall: false },
  fire: { name: "Obiettivo FIRE", description: "A che punto sei e quanto manca", tall: false },
  composition: { name: "Dove sta il patrimonio", description: "La torta con le percentuali", tall: false },
  holdings: { name: "Titoli principali", description: "Le posizioni più grandi", tall: false },
  watchlist: { name: "Watchlist", description: "I titoli che segui", tall: false },
};

/** `/panoramica?personalizza=1` opens the panel (news item, Impostazioni, «Cerca»). */
export const OVERVIEW_CUSTOMISE_PARAM = "personalizza";

/** The page of whoever never used «Personalizza». */
export const DEFAULT_OVERVIEW_SECTIONS: readonly OverviewSectionId[] = ["month", "investments", "accounts"];

/** Saved ids that still exist, without repeats and in order; null when nothing was ever chosen. */
export function parseOverviewSections(saved: readonly string[] | null | undefined): OverviewSectionId[] | null {
  if (!saved) return null;
  return OVERVIEW_SECTION_IDS.filter((id) => saved.includes(id)).sort((a, b) => saved.indexOf(a) - saved.indexOf(b));
}

/** What the page shows: the user's choice, or the default without the investments of whoever has none. */
export function resolveOverviewSections(chosen: readonly OverviewSectionId[] | null, options: { hasInvestments: boolean; available: ReadonlySet<OverviewSectionId> }): OverviewSectionId[] {
  const ids = chosen ?? DEFAULT_OVERVIEW_SECTIONS.filter((id) => id !== "investments" || options.hasInvestments);
  return ids.filter((id) => options.available.has(id));
}

/** Adds a section at the end or takes it off. */
export function toggleOverviewSection(ids: readonly OverviewSectionId[], id: OverviewSectionId): OverviewSectionId[] {
  return ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
}

/** Moves a section to `index`; out of range or unknown leaves the list as it is. */
export function moveOverviewSection(ids: readonly OverviewSectionId[], id: OverviewSectionId, index: number): OverviewSectionId[] {
  if (!ids.includes(id) || index < 0 || index >= ids.length) return [...ids];
  const next = ids.filter((other) => other !== id);
  next.splice(index, 0, id);
  return next;
}

/** Splits the sections between the column beside the chart (one tall, or up to two short) and the rest of the page. */
export function layoutOverviewSections(ids: readonly OverviewSectionId[]): { side: OverviewSectionId[]; rest: OverviewSectionId[] } {
  const short = (id: OverviewSectionId | undefined) => id !== undefined && !OVERVIEW_SECTIONS[id].tall;
  const count = short(ids[0]) && short(ids[1]) ? 2 : Math.min(1, ids.length);
  return { side: ids.slice(0, count), rest: ids.slice(count) };
}
