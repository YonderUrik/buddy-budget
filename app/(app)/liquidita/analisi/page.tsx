"use client";
import { localizedFormats } from "@/lib/localization/format";

import { useLocalization } from "@/lib/localization/provider";

/** Liquidity analysis: period spending, income sources, and accumulated savings. */

import * as React from "react";
import { useRouter } from "next/navigation";
import { MoneyFlowView, SpendViewSwitch, useSpendView } from "@/components/domain/liquidity/money-flow";
import { ArrowDownToLineIcon, PieChartIcon, PiggyBankIcon } from "lucide-react";
import { LoadError } from "@/components/domain/shared";
import { MoneyHero } from "@/components/domain/net-worth";
import {
  LIQUIDITY_HREF,
  MOVEMENTS_LIST_ID,
  PeriodStepper,
  SectionTitle,
  SoftRow,
  SpendByGroup,
  TrendChart,
  liquidityFetchWindow,
  useLiquidity,
  type SpendGroup,
} from "@/components/domain/liquidity";
import { track } from "@/lib/analytics";
import { EXPENSE_GROUP_KEYS, GROUP_DISPLAY, SET_ASIDE_GROUP_KEY, UNCATEGORIZED_GROUP_KEY, type CategoryGroupKey } from "@/lib/categories/groups";
import { authClient } from "@/lib/auth/client";
import { computeAccumulatedSavings, computeIncomeSources } from "@/lib/calc/cashflow";
import {
  computeCategoryBreakdown,
  computeSummary,
  filterTransactions,
  getPeriodRange,
  getPreviousPeriodRange,
  isExpense,
  scaleBudgetForPeriod,
  startOfDay,
} from "@/lib/calc/expenses";
import { computeMonthPace } from "@/lib/calc/month-pace";
import { computeSetAside, withoutSetAside } from "@/lib/calc/set-aside";
import { getTrendRange } from "@/lib/calc/movements";
import { buildAnalysisSentence } from "@/lib/liquidity/analysis-sentence";
import type { FlowMovementTarget } from "@/lib/liquidity/flow-movements";
import { buildCumulativeSpend } from "@/lib/liquidity/spend-curve";

import { monthKey } from "@/lib/calc/budget-plan";
import { useBudgetMonthQuery, useBudgetsQuery } from "@/lib/queries/budgets";
import { useCategoriesQuery } from "@/lib/queries/categories";
import { useTransactionsQuery } from "@/lib/queries/transactions";

export default function LiquiditaAnalisiPage() {
  const { locale: formattingLocale } = useLocalization();
  const { formatCurrency } = localizedFormats(formattingLocale);

  const { t: tr, language } = useLocalization();
  const router = useRouter();
  const [spendView, setSpendView] = useSpendView();
  const flowView = spendView === "percorso";
  const { data: session } = authClient.useSession();
  const currency = session?.user.currency ?? "EUR";
  const { period, setPeriod, referenceDate, setReferenceDate, today: now, accountId, setCategoryId, setFlowSelection, setSearchText } = useLiquidity();
  const today = React.useMemo(() => startOfDay(now), [now]);

  React.useEffect(() => track("liquidity_tab_viewed", { tab: "analisi" }), []);

  const { from, to } = liquidityFetchWindow(referenceDate);
  const { data: transactions, isLoading, isError, refetch } = useTransactionsQuery(from, to, "tutte");
  const categoriesQuery = useCategoriesQuery();
  const categories = React.useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const budgetsQuery = useBudgetsQuery();
  const budgets = React.useMemo(() => budgetsQuery.data ?? [], [budgetsQuery.data]);
  const scoped = React.useMemo(() => filterTransactions(transactions ?? [], { categoryId: null, searchText: "", accountId }), [transactions, accountId]);

  const range = getPeriodRange(period, referenceDate);
  const previous = getPreviousPeriodRange(period, referenceDate);
  // Money set aside («Te futuro») is shown apart, not as spending; without the categories it cannot be told yet.
  const spending = React.useMemo(() => (categoriesQuery.data ? withoutSetAside(scoped, categories) : []), [scoped, categories, categoriesQuery.data]);
  const setAside = React.useMemo(() => computeSetAside(scoped, categories, range), [scoped, categories, range]);
  const spent = computeSummary(spending, range).speseEffettive;
  const spentBefore = computeSummary(spending, previous).speseEffettive;
  const curve = React.useMemo(() => buildCumulativeSpend(spending, range, today), [spending, range, today]);
  const isCurrentMonth = period === "mese" && range.from.getTime() <= today.getTime() && today.getTime() <= range.to.getTime();
  const typical = React.useMemo(() => (isCurrentMonth ? computeMonthPace(scoped, budgets, today, categories).typical : null), [isCurrentMonth, scoped, budgets, today, categories]);

  const breakdown = React.useMemo(
    () => computeCategoryBreakdown(scoped.filter(isExpense), categories, period, referenceDate, today).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount),
    [scoped, categories, period, referenceDate, today]
  );
  const heaviest = breakdown.find((c) => c.group !== SET_ASIDE_GROUP_KEY);
  // A month shows what Budget shows for it (one-month amounts and leftover carried in); longer periods scale the
  // monthly budgets (a year shows twelve months of budget).
  const shownMonth = monthKey(referenceDate);
  const monthPlan = useBudgetMonthQuery(shownMonth, { enabled: period === "mese" && budgets.length > 0 }).data;
  const budgetById = React.useMemo(() => {
    if (period === "mese" && monthPlan?.month === shownMonth) return new Map(monthPlan.categories.filter((c) => c.available > 0).map((c) => [c.categoryId, c.available]));
    return new Map(budgets.filter((b) => Number(b.monthlyAmount) > 0).map((b) => [b.categoryId, scaleBudgetForPeriod(Number(b.monthlyAmount), period)]));
  }, [budgets, period, monthPlan, shownMonth]);
  const groups = React.useMemo(
    () =>
      ([...EXPENSE_GROUP_KEYS, UNCATEGORIZED_GROUP_KEY] as CategoryGroupKey[])
        .map((key) => {
          const items = breakdown.filter((c) => c.group === key);
          return {
            key,
            label: GROUP_DISPLAY[key].label,
            color: GROUP_DISPLAY[key].colorVar,
            amount: items.reduce((sum, c) => sum + c.amount, 0),
            setAside: key === SET_ASIDE_GROUP_KEY,
            categories: items.map((c) => ({ id: c.categoryId, name: c.name, color: c.color, icon: c.icon, amount: c.amount, budget: budgetById.get(c.categoryId) })),
          };
        })
        .filter((g) => g.amount > 0)
        .sort((x, y) => y.amount - x.amount) satisfies SpendGroup[],
    [breakdown, budgetById]
  );
  const sources = computeIncomeSources(scoped, categories, range);
  const flowSources = React.useMemo(() => sources.map((s) => ({ id: s.categoryId, name: s.name, amount: s.amount })), [sources]);
  const flowGroups = React.useMemo(
    () => groups.map((g) => ({ key: g.key, label: tr(g.label), color: g.color, amount: g.amount, categories: g.categories.map((c) => ({ id: c.id, name: c.name, amount: c.amount })) })),
    [groups, tr]
  );
  const pickCategory = (id: string) => {
    setFlowSelection(null);
    setCategoryId(id);
    router.push(LIQUIDITY_HREF);
  };
  const pickFlowMovements = (target: FlowMovementTarget) => {
    const movementRange = target.kind !== "income" && today < range.to ? { ...range, to: today } : range;
    setCategoryId(null);
    setSearchText("");
    setFlowSelection({ target, range: movementRange, period, fetchWindow: { from, to } });
    router.push(`${LIQUIDITY_HREF}#${MOVEMENTS_LIST_ID}`);
    track("liquidity_flow_movements_opened", {
      scope: target.kind === "income" && target.categoryId !== undefined ? "source" : target.kind,
    });
  };
  const savings = computeAccumulatedSavings(spending, getTrendRange(period, referenceDate));
  const saved = savings.length > 0 ? savings[savings.length - 1].cumulative : 0;

  const delta = spent - spentBefore;
  const money = (n: number) => formatCurrency(n, currency, { maximumFractionDigits: 0 });
  const sentence = buildAnalysisSentence({ language, currency, spent, spentBefore, isCurrentMonth, heaviest: heaviest ?? null });

  if (isError || categoriesQuery.isError) return <LoadError message={tr("Impossibile caricare i dati dell'analisi.")} onRetry={() => { refetch(); categoriesQuery.refetch(); }} />;
  return (
    <div className="flex flex-col gap-8" aria-busy={isLoading}>
      <PeriodStepper period={period} onPeriodChange={setPeriod} referenceDate={referenceDate} onReferenceDateChange={setReferenceDate} latest={today} />
      <section aria-label={tr("Spese del periodo")}>
        <p className="max-w-[62ch] text-lg leading-relaxed text-text-2 sm:text-xl">{sentence}</p>
        <p className="mt-6 text-base text-text-2">{tr("Spese del periodo")}</p>
        <MoneyHero value={spent} currency={currency} className="text-5xl leading-none tracking-tight sm:text-7xl" />
        {spentBefore > 0 && (
          <p className="mt-3 text-sm font-semibold tabular-nums" style={{ color: delta > 0 ? "var(--neg)" : "var(--pos)" }}>
            {delta > 0 ? "▲ +" : "▼ −"}
            {money(Math.abs(delta))}{" "}<span className="font-sans font-normal text-text-2">{tr("rispetto al periodo prima")}</span>
          </p>
        )}
        {setAside > 0 && <p className="mt-3 text-sm text-text-2">{tr("In più hai messo da parte {0}: non conta tra le spese.", { 0: money(setAside) })}</p>}
        <div className="-mx-4 mt-2 sm:-mx-6">
          <TrendChart
            points={curve.map((p) => ({ label: p.date, value: p.value }))}
            reference={typical ?? undefined}
            description={tr("Spese cumulate: {0}{1}.", {0: money(spent), 1: typical ? `, contro ${money(typical[Math.max(curve.length - 1, 0)] ?? 0)} di solito a questo punto` : ""})}
            height={200}
            formatValue={money}
            referenceLabel="Di solito"
          />
        </div>
        {typical && <p className="mt-2 text-sm text-text-2">{tr("La linea tratteggiata è la tua spesa media nello stesso tratto di mese.")}</p>}
      </section>
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-label={tr("Dove vanno i soldi")} className={flowView ? "lg:col-span-2" : undefined}>
          <SectionTitle
            icon={PieChartIcon}
            title={tr("Dove vanno i soldi")}
            color="var(--swatch-teal)"
            href={`${LIQUIDITY_HREF}/budget`}
            linkLabel={budgetById.size > 0 ? "Modifica i budget" : "Imposta un budget"}
          />
          <div className="mb-5">
            <SpendViewSwitch value={spendView} onChange={setSpendView} />
          </div>
          {groups.length === 0 && (!flowView || sources.length === 0) ? (
            <p className="text-text-2">{tr("Nessuna spesa da mostrare in questo periodo.")}</p>
          ) : flowView ? (
            <MoneyFlowView
              sources={flowSources}
              groups={flowGroups}
              formatValue={money}
              onPickMovements={pickFlowMovements}
            />
          ) : (
            <SpendByGroup
              groups={groups}
              currency={currency}
              onPickCategory={pickCategory}
            />
          )}
        </section>
        <div className={flowView ? "flex flex-col gap-8 lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-x-12" : "flex flex-col gap-8"}>
          <section aria-label={tr("Da dove arrivano")}>
            <SectionTitle icon={ArrowDownToLineIcon} title={tr("Da dove arrivano")} color="var(--pos)" />
            {sources.length === 0 ? (
              <p className="text-text-2">{tr("Nessuna entrata in questo periodo.")}</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {sources.map((s) => (
                  <SoftRow
                    key={s.categoryId}
                    title={s.name}
                    hint={s.quotaPct !== null ? tr("{0}% delle entrate", {0: Math.round(s.quotaPct)}) : undefined}
                    end={<span className="font-heading font-semibold tabular-nums text-pos">{"+"}{money(s.amount)}</span>}
                    onClick={() => pickFlowMovements({ kind: "income", categoryId: s.categoryId })}
                  />
                ))}
              </div>
            )}
          </section>
          <section aria-label={tr("Risparmio accumulato")}>
            <SectionTitle icon={PiggyBankIcon} title={tr("Risparmio accumulato")} color="var(--swatch-blue)" />
            <SoftRow
              title={saved >= 0 ? tr("Risparmio") : tr("In meno")}
              hint={tr("Entrate meno spese, mese per mese, nei mesi guardati")}
              end={<span className="font-heading font-semibold tabular-nums" style={{ color: saved >= 0 ? "var(--pos)" : "var(--neg)" }}>{saved >= 0 ? "+" : "−"}{money(Math.abs(saved))}</span>}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
