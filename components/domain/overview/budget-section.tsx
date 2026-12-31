"use client";

/** «Budget»: what can still be spent this month within the budgets, with the money per day. */

// Direct file import: the budget barrel also carries the budget sheet and its forms.
import { BudgetBar } from "@/components/domain/budget/budget-bar";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import type { BudgetMonthView } from "@/lib/views/budget-month";
import { SectionCard, SectionEmpty } from "./section-card";

export interface BudgetSectionProps {
  view: BudgetMonthView;
  href?: string;
  onLinkClick?: () => void;
}

export function BudgetSection({ view, href = "/liquidita/budget", onLinkClick }: BudgetSectionProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency } = localizedFormats(locale);
  const money = (value: number) => formatCurrency(value, view.currency, { maximumFractionDigits: 0 });
  if (view.categories.length === 0) {
    return (
      <SectionCard id="overview-budget" title="Budget">
        <SectionEmpty text={tr("Scegli quanto vuoi spendere al mese per vedere qui quanto ti resta.")} href={href} linkLabel={tr("Imposta i budget")} onLinkClick={onLinkClick} />
      </SectionCard>
    );
  }
  const { total } = view;
  const over = total.left < 0;
  return (
    <SectionCard id="overview-budget" title="Budget" href={href} linkLabel="Tutti i budget" onLinkClick={onLinkClick}>
      <div>
        <p className="text-text-2">{over ? tr("Sei oltre i budget di") : tr("Puoi ancora spendere")}</p>
        <p className={over ? "font-heading text-3xl font-medium tabular-nums text-neg" : "font-heading text-3xl font-medium tabular-nums"}>{money(Math.abs(total.left))}</p>
      </div>
      <BudgetBar
        spent={total.spent}
        available={total.available}
        expectedShare={view.expectedShare}
        label={tr("Budget usato: {0}% di {1}", { 0: total.available > 0 ? Math.round((total.spent / total.available) * 100) : 0, 1: money(total.available) })}
      />
      <p className="text-sm text-text-2">
        {tr("Spesi {0} su {1}.", { 0: money(total.spent), 1: money(total.available) })}
        {total.perDay !== null && view.daysLeft !== null && view.daysLeft > 1 ? ` ${tr("Circa {0} al giorno fino a fine mese.", { 0: money(total.perDay) })}` : ""}
      </p>
    </SectionCard>
  );
}
