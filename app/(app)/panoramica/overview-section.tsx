"use client";

/**
 * One section of the Panoramica: each container asks for its own data, so a section the user took off costs nothing.
 * What the net worth chart already loaded (accounts, investments, debts) comes from the page through the same queries.
 */

import * as React from "react";
import dynamic from "next/dynamic";
import { isSyncedAccount, localizedAccountStatus } from "@/components/domain/accounts";
import { GoalsPanoramicaSection, useGoalFormatters } from "@/components/domain/goals";
import { PERIOD_CHANGE_LABELS, type NetWorthCompositionItem } from "@/components/domain/net-worth";
import { AccountsSection, BudgetSection, FireSection, InvestmentsSection, MonthPaceSection, SectionCard, SectionEmpty, TitlesSection, UpcomingDuesSection } from "@/components/domain/overview";
import { track } from "@/lib/analytics";
import { addMonths, endOfMonth, startOfMonth } from "@/lib/calc/expenses";
import { computeMonthPace, MONTH_PACE_LOOKBACK } from "@/lib/calc/month-pace";
import { toDateKey, type NetWorthPeriod } from "@/lib/calc/net-worth";
import type { InvestmentData } from "@/lib/investments/data";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import { overviewBrokers } from "@/lib/overview/investments";
import { OVERVIEW_SECTIONS, type OverviewSectionId } from "@/lib/overview/sections";
import { useAccountsQuery } from "@/lib/queries/accounts";
import { useBudgetMonthQuery, useBudgetsQuery } from "@/lib/queries/budgets";
import { useDebtsQuery } from "@/lib/queries/debts";
import { useBankConnectionsStatusQuery } from "@/lib/queries/gocardless";
import { useGoalsQuery } from "@/lib/queries/goals";
import { useSidebarFireQuery, useSidebarSummaryQuery } from "@/lib/queries/sidebar";
import { useTransactionsQuery } from "@/lib/queries/transactions";
import type { AccountColor, AccountIcon } from "@/lib/validation/accounts";

/** The donut brings the chart library: only who adds this section downloads it. */
const NetWorthCompositionRow = dynamic(() => import("@/components/domain/net-worth/net-worth-composition-row").then((m) => m.NetWorthCompositionRow), {
  loading: () => <SectionSkeleton />,
});

export interface OverviewSectionProps {
  id: OverviewSectionId;
  today: Date;
  currency: string;
  /** Period chosen on the net worth chart: the investments' return follows it. */
  period: NetWorthPeriod;
  investments: { data: InvestmentData | undefined; pending: boolean; failed: boolean };
  composition: NetWorthCompositionItem[];
  /** The section sits beside the net worth chart. */
  beside: boolean;
}

type ContainerProps = OverviewSectionProps & { onLinkClick: () => void };

function SectionSkeleton() {
  return <div className="h-full min-h-52 animate-pulse rounded-3xl bg-muted" aria-busy="true" />;
}

/** A section whose data did not load says so and leaves the rest of the page alone. */
function SectionFailed({ id, onRetry }: { id: OverviewSectionId; onRetry?: () => void }) {
  const { t: tr } = useLocalization();
  return (
    <SectionCard id={`overview-${id}`} title={OVERVIEW_SECTIONS[id].name}>
      <p className="text-text-2">{tr("Non riesco a caricare questi dati.")}</p>
      {onRetry ? <button type="button" onClick={onRetry} className="-ml-2 min-h-11 w-fit cursor-pointer rounded-lg px-2 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">{tr("Riprova")}</button> : null}
    </SectionCard>
  );
}

function MonthContainer({ id, today, currency, beside, onLinkClick }: ContainerProps) {
  const transactions = useTransactionsQuery(toDateKey(addMonths(startOfMonth(today), -MONTH_PACE_LOOKBACK)), toDateKey(endOfMonth(today)), "tutte");
  // Budgets are optional: without them the section has no budget line. With them it reads the same month as Liquidità · Budget.
  const budgets = useBudgetsQuery();
  const { data: plan } = useBudgetMonthQuery(undefined, { enabled: (budgets.data?.length ?? 0) > 0 });
  const pace = React.useMemo(() => {
    const base = computeMonthPace(transactions.data ?? [], budgets.data ?? [], today);
    return plan && plan.categories.length > 0 ? { ...base, budgetTotal: plan.total.available, budgetSpent: plan.total.spent } : base;
  }, [transactions.data, budgets.data, plan, today]);
  if (transactions.isLoading) return <SectionSkeleton />;
  if (transactions.isError) return <SectionFailed id={id} onRetry={() => transactions.refetch()} />;
  return <MonthPaceSection pace={pace} currency={currency} tall={beside} onLinkClick={onLinkClick} />;
}

function InvestmentsContainer({ id, today, currency, period, investments, onLinkClick }: ContainerProps) {
  const { t: tr } = useLocalization();
  const { data, pending, failed } = investments;
  const brokers = React.useMemo(() => (data ? overviewBrokers(data, period, today) : []), [data, period, today]);
  if (!data) return failed ? <SectionFailed id={id} /> : <SectionSkeleton />;
  return <InvestmentsSection brokers={brokers} currency={currency} periodLabel={tr(PERIOD_CHANGE_LABELS[period])} pending={pending} onLinkClick={onLinkClick} />;
}

function AccountsContainer({ id, currency, investments, onLinkClick }: ContainerProps) {
  const { language } = useLocalization();
  const accounts = useAccountsQuery();
  const connections = useBankConnectionsStatusQuery().data;
  if (accounts.isLoading || (!investments.data && !investments.failed)) return <SectionSkeleton />;
  if (accounts.isError) return <SectionFailed id={id} onRetry={() => accounts.refetch()} />;
  const { buildAccountStatus } = localizedAccountStatus(language);
  // A broker's cash is already in its broker's row.
  const brokerCash = new Set(investments.data?.brokerCash?.map((c) => c.accountId));
  const rows = (accounts.data ?? [])
    .filter((account) => !brokerCash.has(account.id))
    .map((account) => {
      const syncInfo = connections?.find((c) => c.accountId === account.id);
      return {
        id: account.id,
        name: account.name,
        color: account.color as AccountColor,
        icon: account.icon as AccountIcon,
        balance: Number(account.balance),
        status: buildAccountStatus({ isAuto: isSyncedAccount(account, syncInfo), syncInfo }).label,
      };
    });
  return <AccountsSection accounts={rows} currency={currency} onLinkClick={onLinkClick} />;
}

function DuesContainer({ id, currency, onLinkClick }: ContainerProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency, formatDateWithYear } = localizedFormats(locale);
  const debts = useDebtsQuery();
  if (debts.isLoading) return <SectionSkeleton />;
  if (!debts.data) return <SectionFailed id={id} onRetry={() => debts.refetch()} />;
  const { nextDue, totalDebt, debtFreeDate } = debts.data.overview;
  const footnote = tr("Residuo dei debiti: {0}{1}", { 0: formatCurrency(totalDebt, currency, { maximumFractionDigits: 0 }), 1: debtFreeDate ? tr(", ultima rata il {0}", { 0: formatDateWithYear(debtFreeDate) }) : "" });
  return <UpcomingDuesSection dues={nextDue} currency={currency} footnote={footnote} onLinkClick={onLinkClick} />;
}

function GoalsContainer({ id, currency, onLinkClick }: ContainerProps) {
  const { t: tr } = useLocalization();
  const goals = useGoalsQuery(true);
  const fmt = useGoalFormatters(goals.data?.currency ?? currency);
  if (goals.isLoading) return <SectionSkeleton />;
  if (!goals.data) return <SectionFailed id={id} onRetry={() => goals.refetch()} />;
  if (goals.data.goals.some((g) => g.status !== "raggiunto")) {
    return <GoalsPanoramicaSection view={goals.data} fmt={fmt} onLinkClick={onLinkClick} className="h-full rounded-3xl bg-card p-5 sm:p-6" />;
  }
  const reached = goals.data.goals.length > 0;
  return (
    <SectionCard id="overview-goals" title={OVERVIEW_SECTIONS.goals.name}>
      <SectionEmpty
        text={reached ? tr("Hai raggiunto tutti i tuoi obiettivi.") : tr("Dai un nome ai tuoi risparmi, come un viaggio o la casa, e vedi quando ci arrivi.")}
        href="/analitiche/obiettivi?nuovo=1&da=panoramica"
        linkLabel={reached ? tr("Creane un altro") : tr("Crea il primo obiettivo")}
        onLinkClick={onLinkClick}
      />
    </SectionCard>
  );
}

function BudgetContainer({ id, onLinkClick }: ContainerProps) {
  const month = useBudgetMonthQuery(undefined);
  if (month.isLoading) return <SectionSkeleton />;
  if (!month.data) return <SectionFailed id={id} onRetry={() => month.refetch()} />;
  return <BudgetSection view={month.data} onLinkClick={onLinkClick} />;
}

function FireContainer({ id, onLinkClick }: ContainerProps) {
  const fire = useSidebarFireQuery();
  if (fire.isLoading) return <SectionSkeleton />;
  if (!fire.data) return <SectionFailed id={id} onRetry={() => fire.refetch()} />;
  return <FireSection data={fire.data} onLinkClick={onLinkClick} />;
}

function CompositionContainer({ currency, composition }: ContainerProps) {
  const { t: tr } = useLocalization();
  return (
    <NetWorthCompositionRow
      items={composition}
      currency={currency}
      title={tr(OVERVIEW_SECTIONS.composition.name)}
      className="h-full rounded-3xl pt-4 pb-5 ring-0 sm:pt-5 sm:pb-6 [&>*]:px-5 sm:[&>*]:px-6"
      onSliceSelect={(key) => {
        if (key === "liquidita" || key === "investimenti" || key === "previdenza") track("overview_composition_slice_selected", { assetClass: key });
      }}
    />
  );
}

function TitlesContainer({ id, onLinkClick }: ContainerProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency } = localizedFormats(locale);
  const summary = useSidebarSummaryQuery();
  if (summary.isLoading) return <SectionSkeleton />;
  if (!summary.data) return <SectionFailed id={id} onRetry={() => summary.refetch()} />;
  const { portfolio, watchlist, currency } = summary.data;
  const row = <T extends { instrumentId: string; label: string; name: string; dayChangePct: number | null; spark: number[]; triggeredAlerts: number }>(item: T, figure: string) => ({ ...item, figure, alert: item.triggeredAlerts > 0 });
  return id === "holdings" ? (
    <TitlesSection
      id="overview-holdings"
      title={OVERVIEW_SECTIONS.holdings.name}
      titles={(portfolio?.holdings ?? []).map((h) => row(h, h.value === null ? "—" : formatCurrency(h.value, currency, { maximumFractionDigits: 0 })))}
      href="/investimenti"
      linkLabel="Tutti i titoli"
      empty={{ text: tr("Aggiungi le tue operazioni per vedere qui le posizioni più grandi."), linkLabel: tr("Vai agli investimenti") }}
      onLinkClick={onLinkClick}
    />
  ) : (
    <TitlesSection
      id="overview-watchlist"
      title={OVERVIEW_SECTIONS.watchlist.name}
      titles={watchlist.map((w) => row(w, w.lastClose === null ? "—" : formatCurrency(w.lastClose, w.currency, { maximumFractionDigits: 2 })))}
      href="/investimenti"
      linkLabel="Tutti i titoli"
      empty={{ text: tr("Non segui ancora nessun titolo. Dalla pagina di un titolo tocca «Segui»."), linkLabel: tr("Vai agli investimenti") }}
      onLinkClick={onLinkClick}
    />
  );
}

const CONTAINERS: Record<OverviewSectionId, React.ComponentType<ContainerProps>> = {
  month: MonthContainer,
  investments: InvestmentsContainer,
  accounts: AccountsContainer,
  dues: DuesContainer,
  goals: GoalsContainer,
  budget: BudgetContainer,
  fire: FireContainer,
  composition: CompositionContainer,
  holdings: TitlesContainer,
  watchlist: TitlesContainer,
};

export function OverviewSection(props: OverviewSectionProps) {
  const Container = CONTAINERS[props.id];
  return <Container {...props} onLinkClick={() => track("overview_section_clicked", { section: props.id })} />;
}
