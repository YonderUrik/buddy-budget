import type { MessageValues } from "@/lib/localization/messages";

/** Progress as 0–100, stopped at both ends: over the target the bar is just full. */
export function fireBarPercent(progress: number): number {
  return Math.min(Math.max(progress, 0), 1) * 100;
}

/** Years to the target in short words («tra 12 anni», «tra meno di un anno», «raggiunto»), null when it cannot be estimated. */
export function yearsToFireText(years: number | null, tr: (source: string, values?: MessageValues) => string): string | null {
  if (years === null) return null;
  if (years <= 0) return tr("raggiunto");
  if (years < 1) return tr("tra meno di un anno");
  const rounded = Math.round(years);
  return rounded === 1 ? tr("tra 1 anno") : tr("tra {0} anni", { 0: rounded });
}
