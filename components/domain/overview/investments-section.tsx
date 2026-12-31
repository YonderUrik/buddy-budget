"use client";

/** «Investimenti»: one row per broker, securities and cash together, with the return in the period of the net worth chart. */

import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import type { OverviewBroker } from "@/lib/overview/investments";
import { cn } from "@/lib/utils";
import { SectionCard, SectionEmpty } from "./section-card";

export interface InvestmentsSectionProps {
  brokers: OverviewBroker[];
  currency: string;
  /** The period in words, already translated («negli ultimi 3 mesi»). */
  periodLabel: string;
  /** The returns of a newly chosen period are on their way: the old ones are not shown under its name. */
  pending?: boolean;
  href?: string;
  onLinkClick?: () => void;
}

export function InvestmentsSection({ brokers, currency, periodLabel, pending = false, href = "/investimenti", onLinkClick }: InvestmentsSectionProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency, formatSignedPct } = localizedFormats(locale);
  const money = (value: number) => formatCurrency(value, currency, { maximumFractionDigits: 0 });
  if (brokers.length === 0) {
    return (
      <SectionCard id="overview-investments" title="Investimenti">
        <SectionEmpty text={tr("Aggiungi le tue operazioni per vedere quanto valgono e quanto rendono.")} href={href} linkLabel={tr("Vai agli investimenti")} onLinkClick={onLinkClick} />
      </SectionCard>
    );
  }
  return (
    <SectionCard id="overview-investments" title="Investimenti" href={href} linkLabel="Portafoglio" onLinkClick={onLinkClick}>
      <div>
        <p className="font-heading text-3xl font-medium tabular-nums">{money(brokers.reduce((sum, b) => sum + b.value, 0))}</p>
        <p className="text-sm text-text-2">{tr("Rendimento {0}", { 0: periodLabel })}</p>
      </div>
      <ul aria-busy={pending}>
        {brokers.map((broker) => (
          <li key={broker.id} className="flex items-center justify-between gap-4 py-2.5">
            <span className="min-w-0">
              <span className="block truncate font-medium">{tr(broker.label)}</span>
              {Math.abs(broker.cash) >= 1 ? (
                <span className="block text-sm tabular-nums text-text-2">{broker.cash > 0 ? tr("di cui {0} liquidi", { 0: money(broker.cash) }) : tr("con {0} di prestito", { 0: money(-broker.cash) })}</span>
              ) : null}
            </span>
            <span className="shrink-0 text-right tabular-nums">
              <span className="block font-heading font-medium">{money(broker.value)}</span>
              {broker.gain !== null && broker.ratio !== null ? (
                <span className={cn("block text-sm transition-opacity", broker.gain < 0 ? "text-neg" : "text-pos", pending && "opacity-0")}>
                  {broker.gain < 0 ? "−" : "+"}{money(Math.abs(broker.gain))} · {formatSignedPct(broker.ratio)}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
