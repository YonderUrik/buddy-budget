"use client";

/**
 * «Percorso» view of «Dove vanno i soldi» in Liquidità › Analisi: a sentence on what came in, went out and was set
 * aside, then the money-flow (Sankey) picture, wide on desktop and in two steps on the phone.
 */

import * as React from "react";
import { SET_ASIDE_GROUP_KEY } from "@/lib/categories/groups";
import { useLocalization } from "@/lib/localization/provider";
import type { FlowGroup, FlowSource, MoneyFlowLabels } from "@/lib/liquidity/money-flow";
import type { FlowMovementTarget } from "@/lib/liquidity/flow-movements";
import { FlowRiver } from "./flow-river";
import { FlowSteps } from "./flow-steps";
import { useWidth } from "./use-width";

export interface MoneyFlowViewProps {
  sources: readonly FlowSource[];
  groups: readonly FlowGroup[];
  formatValue: (n: number) => string;
  /** Opens the movements represented by a node. */
  onPickMovements: (target: FlowMovementTarget) => void;
}

/** Below this width (px) the wide picture has no room for its four columns and the phone steps are shown. */
export const MONEY_FLOW_WIDE_MIN = 640;

/** Shows the responsive money-flow chart with movement drill-downs. */
export function MoneyFlowView({ sources, groups, formatValue, onPickMovements }: MoneyFlowViewProps) {
  const { t: tr, language } = useLocalization();
  const [ref, width] = useWidth<HTMLDivElement>();
  const labels = React.useMemo<MoneyFlowLabels>(
    () => ({
      income: tr("Entrate"),
      // What is left after every group: the money set aside has its own group, «Te futuro».
      saved: tr("Avanzo"),
      fromSavings: tr("Presi dai risparmi"),
      // German nouns keep their capital letter.
      other: (group) => tr("Altre {0}", { 0: language === "de" ? group : group.toLowerCase() }),
    }),
    [tr, language]
  );
  const income = sources.reduce((sum, s) => sum + s.amount, 0);
  const spent = groups.reduce((sum, g) => (g.key === SET_ASIDE_GROUP_KEY ? sum : sum + g.amount), 0);
  const setAside = groups.find((g) => g.key === SET_ASIDE_GROUP_KEY)?.amount ?? 0;
  // The same remainder as the picture: positive «Avanzo», negative «Presi dai risparmi».
  const saved = income - spent - setAside;
  const sentence =
    setAside > 0
      ? saved >= 0
        ? tr("Sono entrati {0}: {1} sono andati in spese, {2} li hai messi da parte e {3} sono rimasti.", { 0: formatValue(income), 1: formatValue(spent), 2: formatValue(setAside), 3: formatValue(saved) })
        : tr("Sono entrati {0}: ne hai spesi {1} e messi da parte {2}. {3} sono arrivati dai risparmi.", { 0: formatValue(income), 1: formatValue(spent), 2: formatValue(setAside), 3: formatValue(-saved) })
      : saved >= 0
      ? tr("Sono entrati {0}: {1} sono andati in spese e {2} sono rimasti da parte.", { 0: formatValue(income), 1: formatValue(spent), 2: formatValue(saved) })
      : tr("Sono entrati {0} e ne hai spesi {1}: {2} sono arrivati dai risparmi.", { 0: formatValue(income), 1: formatValue(spent), 2: formatValue(-saved) });
  const Picture = width >= MONEY_FLOW_WIDE_MIN ? FlowRiver : FlowSteps;

  return (
    <div>
      <p className="mb-6 max-w-[62ch] text-text-2">{sentence}</p>
      {/* Height reserved before the first measure, so the blocks below do not jump. */}
      <div ref={ref} className="min-h-[360px] w-full">
        {width > 0 && <Picture width={width} sources={sources} groups={groups} labels={labels} formatValue={formatValue} description={sentence} onPickMovements={onPickMovements} />}
      </div>
    </div>
  );
}
