"use client";

/** «Prossime rate»: the next instalments of the loans, with the day in evidence. */

import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import { SectionCard, SectionEmpty } from "./section-card";

/** Instalments listed. */
export const UPCOMING_DUES_LIMIT = 3;

export interface UpcomingDue {
  debtId: string;
  name: string;
  /** Due date, "YYYY-MM-DD". */
  date: string;
  amount: number;
  overdue: boolean;
}

export interface UpcomingDuesSectionProps {
  dues: UpcomingDue[];
  currency: string;
  href?: string;
  onLinkClick?: () => void;
  /** Sentence under the list (e.g. what is left to pay and the last instalment). */
  footnote?: string;
}

export function UpcomingDuesSection({ dues, currency, href = "/debiti", onLinkClick, footnote }: UpcomingDuesSectionProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency } = localizedFormats(locale);
  const month = new Intl.DateTimeFormat(locale, { month: "short" });
  if (dues.length === 0) {
    return (
      <SectionCard id="overview-dues" title="Prossime rate">
        <SectionEmpty text={tr("Non hai rate da pagare. Aggiungi un mutuo o un prestito per vedere qui le scadenze.")} href={href} linkLabel={tr("Vai ai debiti")} onLinkClick={onLinkClick} />
      </SectionCard>
    );
  }
  return (
    <SectionCard id="overview-dues" title="Prossime rate" href={href} linkLabel="Debiti" onLinkClick={onLinkClick}>
      <ul>
        {dues.slice(0, UPCOMING_DUES_LIMIT).map((due) => {
          const date = new Date(`${due.date}T00:00:00`);
          return (
            <li key={`${due.debtId}-${due.date}`} className="flex items-center gap-3 py-2.5">
              <span className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-muted py-1 leading-tight" aria-hidden="true">
                <span className="font-heading text-lg font-medium">{date.getDate()}</span>
                <span className="text-xs text-text-2">{month.format(date).replace(".", "")}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{due.name}</span>
                {due.overdue ? <span className="block text-sm text-neg">{tr("Scaduta")}</span> : null}
                <span className="sr-only">{tr(", scadenza {0}", { 0: due.date })}</span>
              </span>
              <span className="shrink-0 font-heading font-medium tabular-nums">{formatCurrency(due.amount, currency, { maximumFractionDigits: 0 })}</span>
            </li>
          );
        })}
      </ul>
      {footnote ? <p className="text-sm text-text-2">{footnote}</p> : null}
    </SectionCard>
  );
}
