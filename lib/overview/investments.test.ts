import { describe, expect, it } from "vitest";
import type { InvestmentData } from "@/lib/investments/data";
import { overviewBrokers, overviewInvestmentsTotals } from "./investments";

const NOW = new Date("2026-09-20T12:00:00Z");

const operation = (id: string, date: string, price: string, statementAccountKey: string | null) => ({
  id, userId: "u", portfolioId: "p", statementAccountKey, instrumentId: "etf", type: "acquisto" as const, date, quantity: "10", price, fxRate: "1", fees: "0", taxes: "0", grossAmount: null, note: null, createdAt: NOW, updatedAt: NOW,
});

function data(overrides: Partial<InvestmentData> = {}): InvestmentData {
  return {
    currency: "EUR",
    portfolios: [],
    instruments: [{ id: "etf", isin: null, name: "ETF", type: "etf", currency: "EUR", priceMode: "auto", priceUnit: "unita", exchange: null, taxRate: "0.26", taxHarmonized: true, createdByUserId: null, dividendsFetchedAt: null, keepBrokerPrices: false, createdAt: NOW, updatedAt: NOW }],
    transactions: [operation("mine", "2026-01-10", "100", null), operation("ibkr", "2026-09-01", "110", "k")],
    brokerSources: [{ accountKey: "k", provider: "interactive-brokers" }],
    prices: [{ instrumentId: "etf", date: "2026-01-10", close: "100", source: "yahoo" }, { instrumentId: "etf", date: "2026-08-01", close: "110", source: "yahoo" }, { instrumentId: "etf", date: "2026-09-18", close: "121", source: "yahoo" }],
    manualPrices: [], fxRates: [], benchmark: null, inflation: [], targets: [], profiles: [], manualBreakdowns: [], riskFreeRates: [],
    ...overrides,
  } as unknown as InvestmentData;
}

describe("overviewBrokers", () => {
  it("gives each broker its value and its return in the period", () => {
    const [first, second] = overviewBrokers(data(), "1mese", NOW);
    expect([first, second].map((b) => b.id).sort()).toEqual(["interactive-brokers", "manual"]);
    for (const broker of [first, second]) {
      expect(broker.value).toBeCloseTo(1210);
      expect(broker.gain).toBeCloseTo(110);
      expect(broker.ratio).toBeCloseTo(0.1);
    }
  });

  it("adds the broker's cash to its value, a margin loan as negative", () => {
    const cash = (balance: number) => ({ brokerCash: [{ accountId: "a", provider: "interactive-brokers", name: "IBKR", balance, statementDate: "2026-09-01" }] });
    expect(overviewBrokers(data(cash(500)), "1mese", NOW)[0]).toMatchObject({ id: "interactive-brokers", value: 1710, cash: 500 });
    expect(overviewBrokers(data(cash(-300)), "1mese", NOW).find((b) => b.id === "interactive-brokers")).toMatchObject({ value: 910, cash: -300 });
  });

  it("keeps a broker with cash only, without a return", () => {
    const only = data({ transactions: [], brokerCash: [{ accountId: "a", provider: "degiro", name: "DEGIRO", balance: 50, statementDate: null }] });
    expect(overviewBrokers(only, "1mese", NOW)).toEqual([{ id: "degiro", label: "DEGIRO", value: 50, cash: 50, gain: null, ratio: null }]);
    expect(overviewInvestmentsTotals(only, NOW)).toBeNull();
  });

  it("sums to the value of the securities", () => {
    expect(overviewInvestmentsTotals(data(), NOW)).toMatchObject({ value: 2420, positions: 1 });
  });
});
