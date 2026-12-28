"use client";

/**
 * Stato condiviso dalle schede di Liquidità: periodo e data di riferimento (Movimenti e Analisi), conto filtrato,
 * categoria e testo di ricerca. Vive nel layout, così cambiando scheda le scelte restano.
 */

import * as React from "react";
import type { ExpensePeriod } from "@/lib/calc/expenses";
import { liquidityFetchWindow } from "@/lib/liquidity/fetch-window";
import type { FlowMovementFilter } from "@/lib/liquidity/flow-movements";

export { liquidityFetchWindow };

export interface FlowMovementSelection extends FlowMovementFilter {
  period: ExpensePeriod;
  fetchWindow: ReturnType<typeof liquidityFetchWindow>;
}

export interface LiquidityState {
  period: ExpensePeriod;
  setPeriod: (period: ExpensePeriod) => void;
  referenceDate: Date;
  setReferenceDate: (date: Date) => void;
  /** Data reale corrente, indipendente dal periodo guardato. */
  today: Date;
  /** Conto di cui si guardano saldo e movimenti (null = tutti). */
  accountId: string | null;
  setAccountId: (accountId: string | null) => void;
  categoryId: string | null;
  setCategoryId: (categoryId: string | null) => void;
  flowSelection: FlowMovementSelection | null;
  setFlowSelection: (selection: FlowMovementSelection | null) => void;
  searchText: string;
  setSearchText: (text: string) => void;
}

const LiquidityContext = React.createContext<LiquidityState | null>(null);

export function LiquidityProvider({
  children,
  initialAccountId = null,
  initialPeriod = "mese",
}: {
  children: React.ReactNode;
  initialAccountId?: string | null;
  initialPeriod?: ExpensePeriod;
}) {
  const [period, setPeriod] = React.useState<ExpensePeriod>(initialPeriod);
  const [referenceDate, setReferenceDate] = React.useState<Date>(() => new Date());
  const [accountId, setAccountId] = React.useState<string | null>(initialAccountId);
  const [categoryId, setCategoryId] = React.useState<string | null>(null);
  const [flowSelection, setFlowSelection] = React.useState<FlowMovementSelection | null>(null);
  const [searchText, setSearchText] = React.useState("");
  const today = React.useMemo(() => new Date(), []);
  const value = React.useMemo<LiquidityState>(
    () => ({ period, setPeriod, referenceDate, setReferenceDate, today, accountId, setAccountId, categoryId, setCategoryId, flowSelection, setFlowSelection, searchText, setSearchText }),
    [period, referenceDate, today, accountId, categoryId, flowSelection, searchText]
  );
  return <LiquidityContext.Provider value={value}>{children}</LiquidityContext.Provider>;
}

/** Stato di Liquidità; da usare solo sotto `LiquidityProvider`. */
export function useLiquidity(): LiquidityState {
  const context = React.useContext(LiquidityContext);
  if (!context) throw new Error("useLiquidity va usato dentro LiquidityProvider");
  return context;
}
