/** What the net worth chart draws: one line per asset class that has money in the period, plus the net worth. */

import type { NetWorthSeriesPoint } from "@/lib/calc/net-worth";
import { assetClassColor, assetClassesInSeries } from "./asset-classes";

export const NET_KEY = "netto";
const DEBTS_KEY = "debiti";

export interface NetWorthLine {
  key: string;
  /** Italian source text, translated by the chart. */
  label: string;
  color: string;
  /** Debts are drawn as a positive amount, dotted: they are what the net worth already has taken off. */
  dotted: boolean;
  values: number[];
}

/** Names in the words people use, shorter than the ones of the composition. */
const LINE_LABELS: Record<string, string> = { liquidita: "Conti", investimenti: "Investimenti", previdenza: "Pensione", debiti: "Debiti", [NET_KEY]: "Netto" };

/**
 * Lines in drawing order (the net worth last, on top). With a single class and no debts the net worth is that class:
 * the result has only the net worth, and there is nothing to split by type.
 */
export function buildNetWorthLines(series: NetWorthSeriesPoint[]): NetWorthLine[] {
  const net: NetWorthLine = { key: NET_KEY, label: LINE_LABELS[NET_KEY], color: "var(--foreground)", dotted: false, values: series.map((p) => p.value) };
  const classes = assetClassesInSeries(series);
  if (classes.length < 2) return [net];
  const lines = classes.map((key): NetWorthLine => ({
    key,
    label: LINE_LABELS[key] ?? key,
    color: assetClassColor(key),
    dotted: key === DEBTS_KEY,
    values: series.map((p) => (key === DEBTS_KEY ? -(p.byClass[key] ?? 0) : (p.byClass[key] ?? 0))),
  }));
  return [...lines, net];
}
