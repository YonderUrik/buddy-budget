"use client";

/** Panoramica: the net worth and its chart, always there, then the sections the user chose with «Personalizza». */

import * as React from "react";
import { WalletIcon } from "lucide-react";
import { buildRenewalAlerts, computeAccountsKpi, RenewalBanner } from "@/components/domain/accounts";
import { buildCompositionItems, marginLoansFromBrokerCash, NetWorthChartCard } from "@/components/domain/net-worth";
import { EmptyState, LoadError, PAGE_TITLE } from "@/components/domain/shared";
import { StartChecklistSection } from "@/components/domain/start";
import { WelcomeChip } from "@/components/domain/welcome";
import { WhatsNewSection } from "@/components/domain/whats-new";
import { authClient } from "@/lib/auth/client";
import { startOfDay } from "@/lib/calc/expenses";
import { buildNetWorthSeries, computeNetWorthChange, toDateKey, type NetWorthByClass, type NetWorthPeriod } from "@/lib/calc/net-worth";
import { useLocalization } from "@/lib/localization/provider";
import { pensionTotalOn } from "@/lib/net-worth/pension-history";
import { overviewInvestmentsTotals } from "@/lib/overview/investments";
import { layoutOverviewSections, type OverviewSectionId } from "@/lib/overview/sections";
import { useAccountsQuery } from "@/lib/queries/accounts";
import { useChartRefreshState } from "@/lib/queries/chart-refresh";
import { useDebtsQuery } from "@/lib/queries/debts";
import { useBankConnectionsStatusQuery } from "@/lib/queries/gocardless";
import { useInvestmentsOverviewQuery } from "@/lib/queries/investments";
import { useNetWorthSnapshotsQuery } from "@/lib/queries/net-worth";
import { usePensionQuery } from "@/lib/queries/pension";
import { useStartQuery } from "@/lib/queries/start";
import { NEW_ACCOUNT_HREF } from "@/lib/start";
import { CustomiseButton, sectionElementId, useCustomisablePage } from "./customise";
import { OverviewSection } from "./overview-section";

/** Start of the snapshots window: the whole history, so changing period needs no new request. */
const NET_WORTH_FETCH_FROM = "2000-01-01";
/** Opens the renewal flow in Conti (the value says where the user comes from). */
const RENEW_HREF = "/liquidita/conti?rinnova=panoramica";
const DEFAULT_PERIOD: NetWorthPeriod = "3mesi";

export default function PanoramicaPage() {
  const { t: tr, locale, language } = useLocalization();
  const currency = authClient.useSession().data?.user.currency ?? "EUR";
  const [period, setPeriod] = React.useState<NetWorthPeriod>(DEFAULT_PERIOD);
  const today = React.useMemo(() => startOfDay(new Date()), []);

  const accountsQuery = useAccountsQuery();
  const snapshotsQuery = useNetWorthSnapshotsQuery(NET_WORTH_FETCH_FROM, toDateKey(today), { compact: true });
  const refreshState = useChartRefreshState(snapshotsQuery);
  const investmentsQuery = useInvestmentsOverviewQuery(period, { keepPrevious: true });
  // An error here never blocks the page: that part is simply missing.
  const debtsQuery = useDebtsQuery();
  const pensionQuery = usePensionQuery();
  const connectionsQuery = useBankConnectionsStatusQuery();
  const startQuery = useStartQuery();

  const accounts = accountsQuery.data ?? [];
  const investmentData = investmentsQuery.data;
  const investments = React.useMemo(() => (investmentData ? overviewInvestmentsTotals(investmentData, today) : null), [investmentData, today]);
  const debtsOverview = debtsQuery.data?.overview;
  const debts = debtsOverview && debtsOverview.totalDebt > 0 ? { total: debtsOverview.totalDebt, count: debtsOverview.openCount } : null;
  const funds = pensionQuery.data?.funds ?? [];
  const pensionValue = pensionTotalOn(funds, toDateKey(today));
  const pension = pensionValue > 0 ? { value: pensionValue, funds: funds.filter((f) => f.snapshots.length > 0).length } : null;
  const todayByClass: NetWorthByClass = {
    liquidita: computeAccountsKpi(accounts).totalLiquidity,
    ...(investments ? { investimenti: investments.value } : {}),
    ...(pension ? { previdenza: pension.value } : {}),
    ...(debts ? { debiti: -debts.total } : {}),
  };
  const series = buildNetWorthSeries(snapshotsQuery.data ?? [], todayByClass, period, today, locale);
  const composition = buildCompositionItems(accounts, investments, debts, pension, language, marginLoansFromBrokerCash(investmentData?.brokerCash));

  const page = useCustomisablePage(investments !== null || (investmentData?.brokerCash?.length ?? 0) > 0);
  const { side, rest } = layoutOverviewSections(page.sections);
  const renderSection = (id: OverviewSectionId, beside: boolean) => (
    <div key={id} id={sectionElementId(id)} className={beside ? "min-w-0 flex-1" : "min-w-0 @3xl:last:odd:col-span-2"}>
      <OverviewSection id={id} today={today} currency={currency} period={period} composition={composition} beside={beside}
        investments={{ data: investmentData, pending: investmentsQuery.isPlaceholderData, failed: investmentsQuery.isError }} />
    </div>
  );

  // Every part of the total is waited for, so the big number and the chart never show a wrong net worth first.
  const isLoading = [accountsQuery, snapshotsQuery, investmentsQuery, debtsQuery, pensionQuery].some((q) => q.isLoading);
  const isError = accountsQuery.isError || snapshotsQuery.isError;
  const isEmpty = accounts.length === 0 && !investments && !pension && !debts;
  const ready = !isLoading && !isError && !isEmpty;
  const retry = () => [accountsQuery, snapshotsQuery, investmentsQuery, debtsQuery, pensionQuery].forEach((q) => void q.refetch());
  const startStatus = startQuery.data;

  return (
    <div className="@container mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:gap-6 sm:p-6">
      {/* On desktop «Cerca» floats at the right of this row (`SearchField`): the padding keeps its place. */}
      <header className="flex items-start justify-between gap-4 max-md:sr-only md:pr-[300px]">
        <h1 className={PAGE_TITLE}>{tr("Panoramica")}</h1>
        {ready ? <CustomiseButton isOpen={page.isOpen} onOpen={page.open} className="-mt-1 max-md:hidden" /> : null}
      </header>
      <div className="flex flex-wrap items-center gap-3 empty:hidden"><WelcomeChip /><WhatsNewSection /></div>
      <RenewalBanner alerts={buildRenewalAlerts(connectionsQuery.data ?? [], today)} renewHref={RENEW_HREF} />

      {isLoading ? (
        <div className="grid gap-6 @3xl:grid-cols-5" aria-busy="true">
          <div className="h-[30rem] animate-pulse rounded-3xl bg-muted @3xl:col-span-3" />
          <div className="h-[30rem] animate-pulse rounded-3xl bg-muted @3xl:col-span-2" />
        </div>
      ) : isError ? (
        <LoadError message={tr("Impossibile caricare i dati della panoramica.")} onRetry={retry} />
      ) : isEmpty ? (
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
          <div className="grid gap-6 @3xl:grid-cols-5">
            <NetWorthChartCard series={series} change={computeNetWorthChange(series)} period={period} onPeriodChange={setPeriod} currency={currency} refreshState={refreshState}
              className={side.length > 0 ? "@3xl:col-span-3" : "@3xl:col-span-5"} />
            {side.length > 0 ? <div className="flex min-w-0 flex-col gap-6 @3xl:col-span-2">{side.map((id) => renderSection(id, true))}</div> : null}
          </div>
          {rest.length > 0 ? <div className="grid gap-6 @3xl:grid-cols-2">{rest.map((id) => renderSection(id, false))}</div> : null}
          <CustomiseButton isOpen={page.isOpen} onOpen={page.open} className="mt-2 self-center md:hidden" />
          {page.panel}
        </>
      )}
    </div>
  );
}
