"use client";

/** «Obiettivo FIRE»: how far the user is from the FIRE number, with the same figures as Analitiche. */

import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import type { SidebarFire } from "@/lib/sidebar/types";
import { fireBarPercent, yearsToFireText } from "./fire-progress";
import { SectionCard, SectionEmpty } from "./section-card";

export interface FireSectionProps {
  data: SidebarFire;
  href?: string;
  onLinkClick?: () => void;
}

export function FireSection({ data, href = "/analitiche", onLinkClick }: FireSectionProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency, formatPct } = localizedFormats(locale);
  const { target, progress, wealth, yearsToFire, currency } = data;
  if (target === null || progress === null) {
    return (
      <SectionCard id="overview-fire" title="Obiettivo FIRE">
        <SectionEmpty text={tr("Indica la spesa annua in pensione in Analitiche per stimare il tuo numero FIRE.")} href={href} linkLabel={tr("Vai ad Analitiche")} onLinkClick={onLinkClick} />
      </SectionCard>
    );
  }
  const percent = fireBarPercent(progress);
  const years = yearsToFireText(yearsToFire, tr);
  const missing = formatCurrency(Math.max(target - wealth, 0), currency, { maximumFractionDigits: 0 });
  return (
    <SectionCard id="overview-fire" title="Obiettivo FIRE" href={href} linkLabel="Analitiche" onLinkClick={onLinkClick}>
      <p className="text-text-2">
        <span className="font-heading text-3xl font-medium tabular-nums text-foreground">{formatPct(percent / 100, 0)}</span> {tr("del numero FIRE")}
      </p>
      <div role="progressbar" aria-label={tr("Avanzamento verso il numero FIRE")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm tabular-nums text-text-2">{progress >= 1 ? tr("Obiettivo raggiunto") : tr("Mancano {0}{1}", { 0: missing, 1: years ? ` · ${years}` : "" })}</p>
    </SectionCard>
  );
}
