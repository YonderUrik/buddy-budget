"use client";
import { useLocalization } from "@/lib/localization/provider";

/** Liquidity movements: account overview, filterable day-by-day feed and monthly summary. */

import Link from "next/link";
import * as React from "react";
import { ArrowLeftRightIcon } from "lucide-react";
import { EmptyState, LoadError } from "@/components/domain/shared";
import {
  LIQUIDITY_HREF,
  LiquidityOverview,
  MonthAside,
  MovementFeed,
  MovementsToolbar,
  liquidityFetchWindow,
  useLiquidity,
  useLiquidityActions,
} from "@/components/domain/liquidity";
import { authClient } from "@/lib/auth/client";
import { computeMonthPace } from "@/lib/calc/month-pace";
import { computeSetAside, withoutSetAside } from "@/lib/calc/set-aside";
import {
  computeGroupTotals,
  computeIncomeSummary,
  computeSummary,
  endOfMonth,
  filterByTransactionType,
  filterTransactions,
  formatPeriodLabel,
  startOfDay,
  startOfMonth,
  type TransactionDirection,
} from "@/lib/calc/expenses";
import { track } from "@/lib/analytics";
import { useAccountsQuery } from "@/lib/queries/accounts";
import { useAttentionQuery } from "@/lib/queries/attention";
import { useBudgetsQuery } from "@/lib/queries/budgets";
import { useCategoriesQuery, useCategoryUsageQuery } from "@/lib/queries/categories";
import { useTransactionsQuery, useTransactionYearsQuery } from "@/lib/queries/transactions";
import { previousYearWithMovements } from "@/lib/liquidity/fetch-window";
import { filterFlowMovements } from "@/lib/liquidity/flow-movements";
import { toDateKey } from "@/lib/calc/net-worth";
import { GROUP_DISPLAY } from "@/lib/categories/groups";
import { Button } from "@/components/ui/button";

export default function LiquiditaPage() {
  const { t: tr, locale } = useLocalization();
  const { data: session } = authClient.useSession();
  const { addAccount, addTransaction } = useLiquidityActions();
  const currency = session?.user.currency ?? "EUR";
  const { today: now, accountId, categoryId, setCategoryId, flowSelection, setFlowSelection, searchText, setSearchText } = useLiquidity();
  const today = React.useMemo(() => startOfDay(now), [now]);
  const [direction, setDirection] = React.useState<TransactionDirection>("tutte");
  const [toFixOnly, setToFixOnly] = React.useState(false);

  React.useEffect(() => track("liquidity_tab_viewed", { tab: "movimenti" }), []);

  const defaultWindow = liquidityFetchWindow(today);
  // Older history loads on demand, one year with movements at a time (empty years are skipped).
  const [olderFrom, setOlderFrom] = React.useState<string | null>(null);
  const from = olderFrom ?? defaultWindow.from;
  const to = defaultWindow.to;
  const recent = useTransactionsQuery(from, to, "tutte", { keepPrevious: true });
  const flowWindow = flowSelection?.fetchWindow ?? defaultWindow;
  const needsFlowWindow = flowSelection !== null && (toDateKey(flowSelection.range.from) < from || toDateKey(flowSelection.range.to) > to);
  const historicalFlow = useTransactionsQuery(flowWindow.from, flowWindow.to, "tutte", { enabled: needsFlowWindow });
  const { data: transactions, isLoading, isError, isFetching, refetch } = needsFlowWindow ? historicalFlow : recent;
  const years = useTransactionYearsQuery().data ?? [];
  const olderYear = previousYearWithMovements(years, from);
  const loadOlder = (year: number) => {
    setOlderFrom(`${year}-01-01`);
    track("transactions_older_loaded", { yearsBack: Number(defaultWindow.from.slice(0, 4)) - year });
  };
  const categoriesQuery = useCategoriesQuery();
  const categories = React.useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const usage = useCategoryUsageQuery().data;
  const accountsQuery = useAccountsQuery();
  const accounts = React.useMemo(() => accountsQuery.data ?? [], [accountsQuery.data]);
  const budgetsQuery = useBudgetsQuery();
  const budgets = React.useMemo(() => budgetsQuery.data ?? [], [budgetsQuery.data]);
  const toFix = useAttentionQuery().data?.uncategorizedCount ?? 0;

  const accountNames = React.useMemo(() => new Map(accounts.map((a) => [a.id, a.name])), [accounts]);
  const fallbackIds = React.useMemo(() => new Set(categories.filter((c) => c.isFallback).map((c) => c.id)), [categories]);
  const all = React.useMemo(() => transactions ?? [], [transactions]);

  const visible = React.useMemo(() => {
    const filtered = filterByTransactionType(filterTransactions(all, { categoryId, searchText, accountId }), direction);
    const inScope = flowSelection ? filterFlowMovements(filtered, categories, flowSelection) : filtered;
    return toFixOnly ? inScope.filter((t) => fallbackIds.has(t.categoryId)) : inScope;
  }, [all, categoryId, searchText, accountId, direction, toFixOnly, fallbackIds, categories, flowSelection]);
  const target = flowSelection?.target;
  const activeCategory = target?.kind === "group" ? null : target?.categoryId ?? categoryId;
  const filterName = target?.kind === "group"
    ? tr(GROUP_DISPLAY[target.groupKey].label)
    : categories.find((category) => category.id === activeCategory)?.name
      ?? (target ? tr(target.kind === "income" && !target.categoryId ? "Entrate" : "Non categorizzato") : undefined);
  const filterLabel = flowSelection
    ? `${filterName} · ${formatPeriodLabel(flowSelection.period, flowSelection.range, locale)}`
    : filterName;
  const clearFilter = () => {
    setFlowSelection(null);
    setCategoryId(null);
  };

  const month = { from: startOfMonth(today), to: endOfMonth(today) };
  const scoped = React.useMemo(() => filterTransactions(categoriesQuery.data ? (recent.data ?? []) : [], { categoryId: null, searchText: "", accountId }), [recent.data, categoriesQuery.data, accountId]);
  const spent = computeSummary(withoutSetAside(scoped, categories), month).speseEffettive;
  const setAside = computeSetAside(scoped, categories, month);
  const income = computeIncomeSummary(scoped, month).entrateEffettive;
  const pace = React.useMemo(() => computeMonthPace(scoped, budgets, today, categories), [scoped, budgets, today, categories]);
  const groups = computeGroupTotals(scoped, categories, "mese", today, today);

  return (
    <div className="flex flex-col gap-8">
      <LiquidityOverview />
      <Link href="/importazioni" className="text-sm font-medium text-primary hover:underline">{tr("Importa da CSV o Excel →")}</Link>
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <MovementsToolbar
            searchText={searchText}
            onSearchTextChange={setSearchText}
            direction={direction}
            onDirectionChange={setDirection}
            toFix={toFix}
            toFixOnly={toFixOnly}
            onToFixOnlyChange={setToFixOnly}
            filterLabel={filterLabel}
            onClearFilter={clearFilter}
          />
          {isLoading ? (
            <div className="flex flex-col gap-3 pt-4" aria-busy="true" aria-label={tr("Caricamento dei movimenti")}>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          ) : isError ? (
            <LoadError message={tr("Impossibile caricare i movimenti.")} onRetry={() => refetch()} />
          ) : all.length === 0 && !searchText && !categoryId && !flowSelection && !toFixOnly && !accountId ? (
            <EmptyState
              icon={ArrowLeftRightIcon}
              title={accounts.length === 0 ? tr("Prima serve un conto") : tr("Nessun movimento ancora")}
              description={accounts.length === 0 ? tr("I movimenti vivono dentro un conto: crealo, poi aggiungi i movimenti a mano o importali da un file.") : tr("Importa il CSV o l'estratto conto della banca, oppure registra un movimento a mano: le categorie e il mese si riempiono da soli.")}
              primary={accounts.length === 0 ? { label: "Crea un conto", onClick: addAccount } : { label: "Importa un file", href: "/importazioni" }}
              secondary={accounts.length === 0 ? undefined : { label: "Aggiungi un movimento", onClick: addTransaction }}
              className="pt-6"
            />
          ) : (
            <MovementFeed
              transactions={visible}
              categories={categories}
              usage={usage}
              accountNames={accountId ? undefined : accountNames}
              currency={currency}
              today={today}
              emptyMessage={searchText || categoryId || flowSelection || toFixOnly ? tr("Nessun movimento corrisponde ai filtri.") : tr("Nessun movimento ancora: collega una banca o aggiungine uno a mano.")}
            />
          )}
          {!flowSelection && !isLoading && !isError && olderYear !== null ? (
            <Button variant="outline" className="h-11 self-center" disabled={isFetching} onClick={() => loadOlder(olderYear)}>
              {isFetching ? tr("Caricamento…") : tr("Mostra i movimenti del {0}", { 0: String(olderYear) })}
            </Button>
          ) : null}
        </div>
        <MonthAside
          income={income}
          spent={spent}
          setAside={setAside}
          typicalSoFar={pace.typicalSoFar}
          toFix={toFix}
          groups={groups}
          currency={currency}
          analysisHref={`${LIQUIDITY_HREF}/analisi`}
          fixHref="/categorizza"
        />
      </div>
    </div>
  );
}
