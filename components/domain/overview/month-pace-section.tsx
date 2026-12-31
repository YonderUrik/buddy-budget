"use client";

/** «Questo mese»: what was spent so far, how that compares with the average, the curve day by day, income and budget. */

import Link from "next/link";
import type { MonthPace } from "@/lib/calc/month-pace";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import { cn } from "@/lib/utils";
import { MonthPaceChart } from "./month-pace-chart";
import { SectionCard } from "./section-card";

export interface MonthPaceSectionProps {
  pace: MonthPace;
  currency: string;
  href?: string;
  /** Where the «Budget» figure leads (Liquidità · Budget). */
  budgetHref?: string;
  /** Taller chart, for the card beside the net worth chart. */
  tall?: boolean;
  onLinkClick?: () => void;
}

export function MonthPaceSection({ pace, currency, href = "/liquidita/analisi", budgetHref = "/liquidita/budget", tall, onLinkClick }: MonthPaceSectionProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency } = localizedFormats(locale);
  const money = (value: number) => formatCurrency(value, currency, { maximumFractionDigits: 0 });
  const difference = pace.typicalSoFar === null ? null : Math.round(pace.spentSoFar - pace.typicalSoFar);
  const budgetLeft = pace.budgetTotal !== null && pace.budgetTotal > 0 ? pace.budgetTotal - pace.budgetSpent : null;

  return (
    <SectionCard id="overview-month" title="Questo mese" href={href} linkLabel="Analisi" onLinkClick={onLinkClick}>
      <div>
        <p className="text-text-2">
          <span className="font-heading text-3xl font-medium tabular-nums text-foreground">{money(pace.spentSoFar)}</span> {tr("spesi")}
        </p>
        {difference === null ? null : difference === 0 ? (
          <p className="text-text-2">{tr("Come la media di questi giorni")}</p>
        ) : (
          <p className={cn("tabular-nums", difference > 0 ? "text-neg" : "text-pos")}>
            {difference > 0 ? tr("{0} in più della media", { 0: money(difference) }) : tr("{0} in meno della media", { 0: money(-difference) })}
          </p>
        )}
      </div>
      {pace.typical || pace.spentSoFar > 0 ? (
        <MonthPaceChart pace={pace} currency={currency} tall={tall} />
      ) : (
        <p className="text-text-2">{tr("Con le prime spese vedrai qui l'andamento del mese.")}</p>
      )}
      <dl className="mt-auto flex flex-wrap gap-x-10 gap-y-2 pt-1">
        <div>
          <dt className="text-sm text-text-2">{tr("Entrate ricevute")}</dt>
          <dd className="font-heading text-lg font-medium tabular-nums text-pos">{money(pace.income)}</dd>
        </div>
        {budgetLeft !== null ? (
          <div>
            <dt className="text-sm text-text-2">{tr("Budget")}</dt>
            <dd className="font-heading text-lg font-medium tabular-nums">
              <Link href={budgetHref} className="hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                {budgetLeft < 0 ? tr("sforato di {0}", { 0: money(-budgetLeft) }) : tr("restano {0}", { 0: money(budgetLeft) })}
              </Link>
            </dd>
          </div>
        ) : null}
      </dl>
    </SectionCard>
  );
}
