import { buildFxTable } from "@/lib/calc/fx";
import { buildPriceIndex, computePortfolioSummary } from "@/lib/calc/investments";
import { toDateKey, type NetWorthPeriod } from "@/lib/calc/net-worth";
import { startOfDay } from "@/lib/calc/expenses";
import { filterInvestmentBrokers, investmentBrokerGroups } from "@/lib/investments/broker-filter";
import type { InvestmentData } from "@/lib/investments/data";
import { computeValueBreakdown } from "@/lib/investments/insights";
import { computePeriodGain } from "@/lib/investments/period-gain";
import { toTransactionInputs } from "@/lib/investments/view";

/** Below half a cent a balance or a value is nothing. */
const EPSILON = 0.005;

export interface OverviewInvestmentsTotals {
  value: number;
  positions: number;
  paid: number;
  marketGain: number;
}

/** One broker of the Panoramica «Investimenti» section: its securities and its cash in one figure. */
export interface OverviewBroker {
  id: string;
  /** Italian source text or a broker's own name. */
  label: string;
  /** Securities plus cash (cash is negative with a margin loan). */
  value: number;
  cash: number;
  /** Gain of the securities in the period, net of what was put in or taken out; null when nothing was invested. */
  gain: number | null;
  /** Time-weighted return of the period (0.01 = 1%). */
  ratio: number | null;
}

function inputsOf(data: InvestmentData) {
  const transactions = toTransactionInputs(data);
  return { transactions, instruments: data.instruments, priceIndex: buildPriceIndex(data.prices, data.manualPrices, transactions), fx: buildFxTable(data.fxRates), userCurrency: data.currency };
}

/** Today's value of the securities, for the net worth chart and the composition; null without operations. */
export function overviewInvestmentsTotals(data: InvestmentData, today: Date): OverviewInvestmentsTotals | null {
  if (data.transactions.length === 0) return null;
  const summary = computePortfolioSummary({ ...inputsOf(data), todayKey: toDateKey(startOfDay(today)) });
  const { paid, market } = computeValueBreakdown(summary);
  return { value: summary.totalValue, positions: summary.rows.length, paid, marketGain: market };
}

/** Every broker with something in it, biggest first, with its return in `period` (`data` must cover that period's prices). */
export function overviewBrokers(data: InvestmentData, period: NetWorthPeriod, today: Date): OverviewBroker[] {
  const groups = investmentBrokerGroups(data);
  const inputs = inputsOf(data);
  const todayKey = toDateKey(startOfDay(today));
  return groups
    .map(({ id, label }): OverviewBroker => {
      const own = filterInvestmentBrokers(data, new Set(groups.filter((g) => g.id !== id).map((g) => g.id)));
      const cash = (own.brokerCash ?? []).reduce((sum, c) => sum + c.balance, 0);
      const common = { ...inputs, transactions: toTransactionInputs(own), instruments: own.instruments };
      const securities = own.transactions.length > 0 ? computePortfolioSummary({ ...common, todayKey }).totalValue : 0;
      const result = own.transactions.length > 0 ? computePeriodGain({ ...common, period, today }) : null;
      return { id, label: id === "manual" ? "Portafoglio" : label, value: securities + cash, cash, gain: result && result.twr !== null ? result.gain : null, ratio: result?.twr ?? null };
    })
    .filter((broker) => Math.abs(broker.value) > EPSILON || Math.abs(broker.cash) > EPSILON)
    .sort((a, b) => b.value - a.value);
}
