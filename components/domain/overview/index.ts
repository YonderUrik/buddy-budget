/**
 * components/domain/overview — barrel file
 *
 * Sections of the Panoramica under the net worth chart. They receive ready data; the queries live in
 * `app/(app)/panoramica/overview-section.tsx`. The «Personalizza» panel is not exported here: the page loads it on demand.
 */

export { SectionHeading } from "./section-heading";
export type { SectionHeadingProps } from "./section-heading";
export { SectionCard, SectionEmpty } from "./section-card";
export type { SectionCardProps, SectionEmptyProps } from "./section-card";
export { MonthPaceSection } from "./month-pace-section";
export type { MonthPaceSectionProps } from "./month-pace-section";
export { MonthPaceChart } from "./month-pace-chart";
export type { MonthPaceChartProps } from "./month-pace-chart";
export { InvestmentsSection } from "./investments-section";
export type { InvestmentsSectionProps } from "./investments-section";
export { AccountsSection, OVERVIEW_ACCOUNTS_LIMIT } from "./accounts-section";
export type { AccountsSectionProps, OverviewAccount } from "./accounts-section";
export { UpcomingDuesSection, UPCOMING_DUES_LIMIT } from "./upcoming-dues-section";
export type { UpcomingDue, UpcomingDuesSectionProps } from "./upcoming-dues-section";
export { BudgetSection } from "./budget-section";
export type { BudgetSectionProps } from "./budget-section";
export { FireSection } from "./fire-section";
export type { FireSectionProps } from "./fire-section";
export { TitlesSection, OVERVIEW_TITLES_LIMIT } from "./titles-section";
export type { OverviewTitle, TitlesSectionProps } from "./titles-section";
