"use client";
import { localizedFormats } from "@/lib/localization/format";

import { useLocalization } from "@/lib/localization/provider";

/** Pagina Panoramica: patrimonio netto nel tempo, composizione per classe di asset e riepilogo del mese corrente. */

import * as React from "react";
import { WalletIcon } from "lucide-react";
import { RenewalBanner, buildRenewalAlerts, computeAccountsKpi } from "@/components/domain/accounts";
import {
  buildCompositionItems,
  marginLoansFromBrokerCash,
  NetWorthChartCard,
  NetWorthCompositionRow,
} from "@/components/domain/net-worth";
import { InvestmentsPulseSection, MonthPaceSection, OverviewVoice, UpcomingDuesSection } from "@/components/domain/overview";
import { GoalsPanoramicaSection, useGoalFormatters } from "@/components/domain/goals";
import { EmptyState, LoadError } from "@/components/domain/shared";
import { StartChecklistSection } from "@/components/domain/start";
import { WhatsNewSection } from "@/components/domain/whats-new";
import { WelcomeChip } from "@/components/domain/welcome";
import { track } from "@/lib/analytics";
import { authClient } from "@/lib/auth/client";
import { addMonths, endOfMonth, startOfDay, startOfMonth } from "@/lib/calc/expenses";
import { computeMonthPace, MONTH_PACE_LOOKBACK } from "@/lib/calc/month-pace";
import {
  buildNetWorthSeries,
  computeNetWorthChange,
  excludeClassFromSeries,
  toDateKey,
  type NetWorthByClass,
  type NetWorthPeriod,
} from "@/lib/calc/net-worth";
import { computeValueBreakdown } from "@/lib/investments/insights";
import { buildInvestmentsView } from "@/lib/investments/view";
import { useDebtsQuery } from "@/lib/queries/debts";
import { useGoalsQuery } from "@/lib/queries/goals";
import { isCountryPathAvailable } from "@/lib/localization/config";
import { useCategoriesQuery } from "@/lib/queries/categories";
import { useBudgetMonthQuery, useBudgetsQuery } from "@/lib/queries/budgets";
import { useAccountsQuery } from "@/lib/queries/accounts";
import { useBankConnectionsStatusQuery } from "@/lib/queries/gocardless";
import { useInvestmentsOverviewQuery } from "@/lib/queries/investments";
import { usePensionInNetWorth } from "@/lib/hooks/use-pension-in-net-worth";
import { usePensionQuery } from "@/lib/queries/pension";

import { pensionTotalOn } from "@/lib/net-worth/pension-history";
import { useNetWorthSnapshotsQuery } from "@/lib/queries/net-worth";
import { useChartRefreshState } from "@/lib/queries/chart-refresh";
import { NEW_ACCOUNT_HREF, shouldShowChecklist } from "@/lib/start";
import { useStartQuery } from "@/lib/queries/start";
import { useTransactionsQuery } from "@/lib/queries/transactions";
import { useHydrated } from "@/lib/hooks/use-hydrated";

/** Inizio della finestra di fetch degli snapshot: tutto lo storico, così il cambio periodo non richiede nuove richieste. */
const NET_WORTH_FETCH_FROM = "2000-01-01";
/** Per il valore di oggi degli investimenti basta l'ultimo mese di prezzi. */
const INVESTMENTS_PERIOD: NetWorthPeriod = "1mese";
/** Porta in Conti e vi apre subito il flusso di rinnovo (il valore dice da dove si arriva). */
const RENEW_PATH = "/liquidita/conti?rinnova=";
const DEFAULT_PERIOD: NetWorthPeriod = "3mesi";

/** Dove porta ogni tessera: il valore va nell'evento `overview_tile_clicked`. */
const TILE_MONTH = "mese";
const TILE_DUES = "scadenze";
const TILE_INVESTMENTS = "investimenti";
const TILE_GOALS = "obiettivi";


export default function PanoramicaPage() {
  const { locale: formattingLocale, language, productCountry } = useLocalization();
  const { formatCurrency, formatDateWithYear } = localizedFormats(formattingLocale);
  const MONTH_NAME_FORMAT = new Intl.DateTimeFormat(formattingLocale, { month: "long" });
  const HEADER_DATE_FORMAT = new Intl.DateTimeFormat(formattingLocale, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

  const { t: tr } = useLocalization();
  const { data: session } = authClient.useSession();
  // Il nome arriva dalla sessione nel browser: lo mostriamo dopo l'idratazione, così l'HTML del server coincide.
  const hydrated = useHydrated();
  const currency = session?.user.currency ?? "EUR";
  // Gli obiettivi vivono in Analitiche: dove le Analitiche non ci sono (Germania) non si chiedono.
  const goalsAvailable = isCountryPathAvailable(productCountry, "/analitiche/obiettivi");
  const goalsQuery = useGoalsQuery(goalsAvailable);
  const goalFmt = useGoalFormatters(goalsQuery.data?.currency ?? currency);
  const [period, setPeriod] = React.useState<NetWorthPeriod>(DEFAULT_PERIOD);
  const today = React.useMemo(() => startOfDay(new Date()), []);
  // Il mese corrente più i precedenti: servono a dire se si spende più del solito a questo punto del mese.
  const monthRange = React.useMemo(() => ({ from: addMonths(startOfMonth(today), -MONTH_PACE_LOOKBACK), to: endOfMonth(today) }), [today]);

  const accountsQuery = useAccountsQuery();
  const snapshotsQuery = useNetWorthSnapshotsQuery(NET_WORTH_FETCH_FROM, toDateKey(today), { compact: true });
  const refreshState = useChartRefreshState(snapshotsQuery);
  const monthTransactionsQuery = useTransactionsQuery(toDateKey(monthRange.from), toDateKey(monthRange.to), "tutte");
  // I budget sono opzionali: senza, la tessera del mese salta la barra.
  const budgetsQuery = useBudgetsQuery();
  // The month's spending needs the categories: money set aside («Te futuro») is not spent.
  const categoriesQuery = useCategoriesQuery();
  const investmentsQuery = useInvestmentsOverviewQuery(INVESTMENTS_PERIOD);
  // Un errore sui debiti non blocca la Panoramica: semplicemente non compaiono.
  const debtsQuery = useDebtsQuery();
  // Lo stesso vale per la previdenza.
  const pensionQuery = usePensionQuery();
  // Anche questo è opzionale: se lo stato delle connessioni non carica, semplicemente non c'è il banner.
  const connectionsQuery = useBankConnectionsStatusQuery();
  // I primi passi sono un di più: se non caricano, la Panoramica funziona lo stesso.
  const startQuery = useStartQuery();
  const startStatus = startQuery.data;
  const renewalAlerts = buildRenewalAlerts(connectionsQuery.data ?? [], today);

  const isLoading =
    accountsQuery.isLoading || snapshotsQuery.isLoading || monthTransactionsQuery.isLoading || categoriesQuery.isLoading || investmentsQuery.isLoading;
  const isError = accountsQuery.isError || snapshotsQuery.isError || monthTransactionsQuery.isError || categoriesQuery.isError;
  const retry = () => {
    accountsQuery.refetch();
    snapshotsQuery.refetch();
    monthTransactionsQuery.refetch();
    categoriesQuery.refetch();
    investmentsQuery.refetch();
    debtsQuery.refetch();
    pensionQuery.refetch();
  };

  const accounts = accountsQuery.data ?? [];
  const { totalLiquidity } = computeAccountsKpi(accounts);
  // Un errore sugli investimenti non blocca la Panoramica: si mostra la sola liquidità.
  const investments = React.useMemo(() => {
    if (!investmentsQuery.data || investmentsQuery.data.transactions.length === 0) return null;
    const { summary } = buildInvestmentsView(investmentsQuery.data, INVESTMENTS_PERIOD, today);
    const { paid, market } = computeValueBreakdown(summary);
    return { value: summary.totalValue, positions: summary.rows.length, paid, marketGain: market };
  }, [investmentsQuery.data, today]);
  const debtsData = debtsQuery.data?.overview;
  const debts = debtsData && debtsData.totalDebt > 0 ? { total: debtsData.totalDebt, count: debtsData.openCount } : null;
  const pensionFunds = pensionQuery.data?.funds ?? [];
  const pensionValue = pensionTotalOn(pensionFunds, toDateKey(today));
  const pension = pensionValue > 0 ? { value: pensionValue, funds: pensionFunds.filter((f) => f.snapshots.length > 0).length } : null;
  const todayByClass: NetWorthByClass = {
    liquidita: totalLiquidity,
    ...(investments ? { investimenti: investments.value } : {}),
    ...(pension ? { previdenza: pension.value } : {}),
    ...(debts ? { debiti: -debts.total } : {}),
  };
  const [pensionIncluded, setPensionIncluded] = usePensionInNetWorth();
  const fullSeries = buildNetWorthSeries(snapshotsQuery.data ?? [], todayByClass, period, today, formattingLocale);
  // Escludere la previdenza toglie solo il totale: l'area resta nel grafico (in grigio).
  const series = pensionIncluded ? fullSeries : excludeClassFromSeries(fullSeries, "previdenza");
  const change = computeNetWorthChange(series);
  const compositionItems = buildCompositionItems(accounts, investments, debts, pension ? { ...pension, excluded: !pensionIncluded } : null, language, marginLoansFromBrokerCash(investmentsQuery.data?.brokerCash));
  // With budgets, «Budget» reads the same month as Liquidità · Budget (carried leftover and single-month amounts included).
  const budgetMonthQuery = useBudgetMonthQuery(undefined, { enabled: (budgetsQuery.data?.length ?? 0) > 0 });
  const pace = React.useMemo(() => {
    const base = computeMonthPace(categoriesQuery.data ? (monthTransactionsQuery.data ?? []) : [], budgetsQuery.data ?? [], today, categoriesQuery.data ?? []);
    const plan = budgetMonthQuery.data;
    return plan && plan.categories.length > 0 ? { ...base, budgetTotal: plan.total.available, budgetSpent: plan.total.spent } : base;
  }, [monthTransactionsQuery.data, categoriesQuery.data, budgetsQuery.data, budgetMonthQuery.data, today]);
  const monthLabel = MONTH_NAME_FORMAT.format(today);
  const dues = debtsData?.nextDue ?? [];
  const debtsFootnote = debtsData ? tr("Residuo dei debiti: {0}{1}", { 0: formatCurrency(debtsData.totalDebt, currency, { maximumFractionDigits: 0 }), 1: debtsData.debtFreeDate ? tr(", ultima rata il {0}", {0: formatDateWithYear(debtsData.debtFreeDate)}) : "" }) : undefined;
  const headerDate = HEADER_DATE_FORMAT.format(today);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:gap-6 sm:p-6">
      <OverviewVoice
        firstName={hydrated ? session?.user.name?.split(" ")[0] : undefined}
        dateLabel={headerDate.charAt(0).toUpperCase() + headerDate.slice(1)}
        pace={pace}
        monthLabel={monthLabel}
        currency={currency}
        nextDue={dues[0] ? { name: dues[0].name, date: dues[0].date, amount: dues[0].amount } : null}
        today={today}
        dateAside={<><WelcomeChip /><WhatsNewSection /></>}
      />

      <RenewalBanner alerts={renewalAlerts} renewHref={`${RENEW_PATH}panoramica`} />

      {isLoading ? (
        <div className="flex flex-col gap-6" aria-busy="true">
          <div className="h-80 animate-pulse rounded-xl bg-muted" />
          <div className="h-36 animate-pulse rounded-xl bg-muted" />
          <div className="h-28 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : isError ? (
        <LoadError message={tr("Impossibile caricare i dati della panoramica.")} onRetry={retry} />
      ) : accounts.length === 0 && !investments && !pension ? (
        // A new user sees «Primi passi» in a single centred column: the next step on top, with the sample data beside it.
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-10 sm:pt-4">
          {startStatus ? (
            <StartChecklistSection status={startStatus} forceVisible />
          ) : startQuery.isLoading ? (
            <div className="h-96 animate-pulse rounded-3xl bg-muted" aria-busy="true" />
          ) : (
            <EmptyState icon={WalletIcon} title={tr("Nessun conto ancora")} description={tr("Aggiungi un conto per vedere il tuo patrimonio netto.")} primary={{ label: "Crea un conto", href: NEW_ACCOUNT_HREF }} />
          )}
        </div>
      ) : (
        <>
          {startStatus ? <StartChecklistSection status={startStatus} /> : null}
          <NetWorthChartCard
            series={series}
            change={change}
            period={period}
            onPeriodChange={setPeriod}
            currency={currency}
            pensionIncluded={pensionIncluded}
            onPensionIncludedChange={setPensionIncluded}
            refreshState={refreshState}
          />
          <div className="grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-5">
            <div className="flex flex-col gap-10 lg:col-span-3">
              <NetWorthCompositionRow items={compositionItems} currency={currency} title={tr("Dove sta il patrimonio")}
                className="bg-transparent p-0 ring-0"
                onSliceSelect={(key) => {
                  if (key === "liquidita" || key === "investimenti" || key === "previdenza") track("overview_composition_slice_selected", { assetClass: key });
                }}
              />
              <MonthPaceSection pace={pace} monthLabel={monthLabel} currency={currency} onLinkClick={() => track("overview_tile_clicked", { tile: TILE_MONTH })} />
            </div>
            <div className="flex flex-col gap-8 lg:col-span-2">
              <UpcomingDuesSection dues={dues} currency={currency} footnote={debtsFootnote} onLinkClick={() => track("overview_tile_clicked", { tile: TILE_DUES })} />
              {goalsAvailable && goalsQuery.data ? (
                <GoalsPanoramicaSection
                  view={goalsQuery.data}
                  fmt={goalFmt}
                  href="/analitiche/obiettivi"
                  newHref="/analitiche/obiettivi?nuovo=1&da=panoramica"
                  onLinkClick={() => track("overview_tile_clicked", { tile: TILE_GOALS })}
                  showInvite={!startStatus || !shouldShowChecklist(startStatus)}
                />
              ) : null}
              {investments ? (
                <InvestmentsPulseSection
                  value={investments.value}
                  paid={investments.paid}
                  marketGain={investments.marketGain}
                  positions={investments.positions}
                  currency={currency}
                  onLinkClick={() => track("overview_tile_clicked", { tile: TILE_INVESTMENTS })}
                />
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
