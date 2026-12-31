/**
 * components/domain/net-worth — barrel file
 *
 * Punto di ingresso unico per i componenti della schermata Panoramica.
 */

export { NetWorthPeriodSelector } from "./net-worth-period-selector";
export type { NetWorthPeriodSelectorProps } from "./net-worth-period-selector";
export { NetWorthChartCard, PERIOD_CHANGE_LABELS } from "./net-worth-chart-card";
export type { NetWorthChartCardProps } from "./net-worth-chart-card";
export { NetWorthLineChart } from "./net-worth-line-chart";
export type { NetWorthChartView, NetWorthLineChartProps } from "./net-worth-line-chart";
export { buildNetWorthLines, NET_KEY } from "./net-worth-lines";
export type { NetWorthLine } from "./net-worth-lines";
export { NetWorthCompositionRow } from "./net-worth-composition-row";
export type { NetWorthCompositionRowProps } from "./net-worth-composition-row";
export { buildCompositionItems, computeInvestedShare, marginLoansFromBrokerCash, MARGIN_LOAN_LABEL, MARKET_HIGHLIGHT_LABEL } from "./net-worth-composition-row.utils";
export type { CompositionHighlight, DebtsComposition, InvestmentsComposition, MarginLoanComposition, NetWorthCompositionItem, PensionComposition } from "./net-worth-composition-row.utils";
export {
  ASSET_CLASS_COLORS,
  ASSET_CLASS_LABELS,
  ASSET_CLASS_ORDER,
  assetClassColor,
  assetClassLabel,
  assetClassesInSeries,
  FALLBACK_ASSET_CLASS_COLOR,
} from "./asset-classes";
export { ChartRefreshNote, CHART_REFRESH_MESSAGES } from "./chart-refresh-note";
export type { ChartRefreshNoteProps } from "./chart-refresh-note";
export { MoneyHero } from "./money-hero";
export type { MoneyHeroProps } from "./money-hero";
