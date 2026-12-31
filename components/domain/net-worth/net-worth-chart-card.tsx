"use client";

/**
 * Opening of the Panoramica: today's net worth, how it changed in the period and its chart, by type or as a total.
 * It is the one part of the page that cannot be removed.
 */

import * as React from "react";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { SegmentedControl } from "@/components/domain/shared";
import { track } from "@/lib/analytics/track";
import type { NetWorthChange, NetWorthPeriod, NetWorthSeriesPoint } from "@/lib/calc/net-worth";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import type { ChartRefreshState } from "@/lib/net-worth/refresh-status";
import { cn } from "@/lib/utils";
import { ChartRefreshNote, CHART_REFRESH_MESSAGES } from "./chart-refresh-note";
import { MoneyHero } from "./money-hero";
import { NetWorthLineChart, type NetWorthChartView } from "./net-worth-line-chart";
import { buildNetWorthLines } from "./net-worth-lines";
import { NetWorthPeriodSelector } from "./net-worth-period-selector";

const VIEW_OPTIONS = [
  { value: "tipo", label: "Per tipo" },
  { value: "totale", label: "Totale" },
] as const satisfies readonly { value: NetWorthChartView; label: string }[];

/** The period in words, after a change («+320 € negli ultimi 3 mesi»). Italian source texts. */
export const PERIOD_CHANGE_LABELS: Record<NetWorthPeriod, string> = {
  "1mese": "nell'ultimo mese",
  "3mesi": "negli ultimi 3 mesi",
  "1anno": "nell'ultimo anno",
  max: "dall'inizio",
};

const NO_HISTORY_MESSAGE = "L'andamento comparirà nei prossimi giorni.";

export interface NetWorthChartCardProps {
  series: NetWorthSeriesPoint[];
  change: NetWorthChange;
  period: NetWorthPeriod;
  onPeriodChange: (period: NetWorthPeriod) => void;
  currency: string;
  /** Imported data on its way into the chart (see `useChartRefreshState`): shows a note and dims the old curve. */
  refreshState?: ChartRefreshState;
  className?: string;
}

export function NetWorthChartCard({ series, change, period, onPeriodChange, currency, refreshState = null, className }: NetWorthChartCardProps) {
  const { t: tr, locale } = useLocalization();
  const { formatCurrency, formatPct } = localizedFormats(locale);
  const [chosenView, setView] = React.useState<NetWorthChartView>("tipo");
  const lines = React.useMemo(() => buildNetWorthLines(series), [series]);
  // One type and no debts: its line would lie under the net worth, so there is only the total.
  const hasTypes = lines.length > 1;
  const view = hasTypes ? chosenView : "totale";
  const hasHistory = series.length >= 2;
  const isNegative = change.delta < 0;
  const sign = isNegative ? "−" : "+";
  const Trend = isNegative ? TrendingDownIcon : TrendingUpIcon;
  const money = (value: number) => formatCurrency(value, currency, { maximumFractionDigits: 0 });
  const changeView = (next: NetWorthChartView) => {
    setView(next);
    track("net_worth_view_changed", { view: next });
  };

  return (
    <section aria-labelledby="net-worth-title" className={cn("flex min-w-0 flex-col gap-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="net-worth-title" className="text-base font-medium text-text-2">{tr("Patrimonio netto")}</h2>
          <MoneyHero value={change.end} currency={currency} className="text-5xl sm:text-6xl" />
          {hasHistory ? (
            <p className={cn("tabular-nums", isNegative ? "text-neg" : "text-pos")}>
              <Trend className="mr-1 inline size-4" aria-hidden="true" />
              {sign}{money(Math.abs(change.delta))}
              {change.deltaPct !== null ? ` (${sign}${formatPct(Math.abs(change.deltaPct))})` : ""}{" "}
              <span className="text-text-2">{tr(PERIOD_CHANGE_LABELS[period])}</span>
            </p>
          ) : (
            <p className="text-sm text-text-2" role="status" aria-live="polite">{tr(refreshState ? CHART_REFRESH_MESSAGES[refreshState] : NO_HISTORY_MESSAGE)}</p>
          )}
        </div>
        {hasHistory && hasTypes ? <SegmentedControl options={VIEW_OPTIONS} value={view} onChange={changeView} ariaLabel={tr("Vista del grafico")} /> : null}
      </div>
      {hasHistory ? (
        <>
          <div className="relative">
            <ChartRefreshNote state={refreshState} />
            <NetWorthLineChart
              series={series}
              lines={lines}
              view={view}
              period={period}
              currency={currency}
              summary={tr("Patrimonio netto {0}: da {1} a {2}.", { 0: tr(PERIOD_CHANGE_LABELS[period]), 1: money(change.start), 2: money(change.end) })}
              className={cn("transition-opacity duration-200", refreshState && "opacity-50")}
            />
          </div>
          <div className="flex justify-center">
            <NetWorthPeriodSelector value={period} onChange={onPeriodChange} />
          </div>
        </>
      ) : null}
    </section>
  );
}
