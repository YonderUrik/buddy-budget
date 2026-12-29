"use client";
import { localizedFormats } from "@/lib/localization/format";

import { useLocalization } from "@/lib/localization/provider";

/** Sezione "Questo mese": curva della spesa contro il solito, budget residuo ed entrate. Aperta sulla pagina, senza riquadro. */

import Link from "next/link";
import { WalletIcon } from "lucide-react";

import type { MonthPace } from "@/lib/calc/month-pace";
import { cn } from "@/lib/utils";
import { MonthPaceChart } from "./month-pace-chart";
import { SectionHeading } from "./section-heading";

export interface MonthPaceSectionProps {
  pace: MonthPace;
  /** Nome del mese già formattato ("ottobre"). */
  monthLabel: string;
  currency: string;
  href?: string;
  /** Where the «Budget» figure leads (Liquidità · Budget). */
  budgetHref?: string;
  onLinkClick?: () => void;
  className?: string;
}

export function MonthPaceSection({ pace, monthLabel, currency, href = "/liquidita/analisi", budgetHref = "/liquidita/budget", onLinkClick, className }: MonthPaceSectionProps) {
  const { locale: formattingLocale } = useLocalization();
  const { formatCurrency } = localizedFormats(formattingLocale);

  const { t: tr } = useLocalization();
  const format = (value: number) => formatCurrency(value, currency, { maximumFractionDigits: 0 });
  const budgetUsed = pace.budgetTotal && pace.budgetTotal > 0 ? Math.min(1, pace.budgetSpent / pace.budgetTotal) : null;
  const overBudget = pace.budgetTotal !== null && pace.budgetSpent > pace.budgetTotal;

  return (
    <section aria-labelledby="overview-month" className={cn("flex flex-col gap-4", className)}>
      <SectionHeading id="overview-month" icon={WalletIcon} title={tr("Il mese di {0}", {0: monthLabel})} color="var(--swatch-teal)" href={href} linkLabel={tr("Movimenti")} onLinkClick={onLinkClick} />
      <MonthPaceChart pace={pace} currency={currency} />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 pt-4 text-sm">
        <div>
          <dt className="text-muted-foreground">{tr("Entrate ricevute")}</dt>
          <dd className="font-heading text-lg font-medium tabular-nums text-pos">{format(pace.income)}</dd>
        </div>
        {pace.setAsideSoFar > 0 && (
          <div>
            <dt className="text-muted-foreground">{tr("Messo da parte")}</dt>
            <dd className="font-heading text-lg font-medium tabular-nums text-foreground">{format(pace.setAsideSoFar)}</dd>
          </div>
        )}
        {budgetUsed !== null && pace.budgetTotal !== null ? (
          <div>
            <dt className="text-muted-foreground">{tr("Budget")}</dt>
            <dd className="font-heading text-lg font-medium tabular-nums text-foreground">
              <Link href={budgetHref} className="hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                {overBudget ? tr("sforato di {0}", {0: format(pace.budgetSpent - pace.budgetTotal)}) : tr("restano {0}", {0: format(pace.budgetTotal - pace.budgetSpent)})}
              </Link>
            </dd>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={Math.round(budgetUsed * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={tr("Budget usato: {0}% di {1}", {0: Math.round(budgetUsed * 100), 1: format(pace.budgetTotal)})}
            >
              <div className={cn("h-full rounded-full", overBudget ? "bg-neg" : "bg-primary")} style={{ width: `${budgetUsed * 100}%` }} />
            </div>
          </div>
        ) : null}
      </dl>
    </section>
  );
}
