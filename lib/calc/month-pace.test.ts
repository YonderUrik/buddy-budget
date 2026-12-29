import { describe, expect, it } from "vitest";
import type { Budget } from "@/lib/db/schema/budgets";
import type { Category } from "@/lib/db/schema/categories";
import type { Transaction } from "@/lib/db/schema/transactions";
import { computeMonthPace } from "./month-pace";

function tx(date: string, amount: string, categoryId = "c1"): Transaction {
  return {
    id: crypto.randomUUID(),
    userId: "u",
    accountId: "a",
    categoryId,
    description: "x",
    rawDescription: null,
    merchantCategoryCode: null,
    bankCategory: null,
    note: null,
    amount,
    excludedAmount: "0.00",
    date,
    source: "manuale",
    externalId: null,
    categorySource: null,
    categoryConfidence: null,
    categorizedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Transaction;
}

const today = new Date(2026, 9, 6);
const categories = [
  { id: "c1", type: "dovuta", isFallback: false },
  { id: "c2", type: "voluta", isFallback: false },
  { id: "fund", type: "futuro", isFallback: false },
] as Category[];

describe("computeMonthPace", () => {
  it("confronta lo speso con la media dello stesso tratto dei mesi passati", () => {
    const transactions = [
      tx("2026-10-02", "-100.00"),
      tx("2026-10-05", "2350.00"),
      tx("2026-09-03", "-60.00"),
      tx("2026-09-20", "-500.00"), // dopo il giorno 6: non conta per il confronto
      tx("2026-08-04", "-40.00"),
    ];
    const pace = computeMonthPace(transactions, [], today, categories);
    expect(pace.spentSoFar).toBe(100);
    expect(pace.income).toBe(2350);
    expect(pace.typicalSoFar).toBe(50);
    expect(pace.budgetTotal).toBeNull();
    expect(pace.dayOfMonth).toBe(6);
    expect(pace.daysInMonth).toBe(31);
  });

  it("costruisce le curve cumulate del mese e del solito", () => {
    const pace = computeMonthPace([tx("2026-10-02", "-100.00"), tx("2026-10-04", "-20.00"), tx("2026-09-03", "-60.00"), tx("2026-09-20", "-40.00")], [], today, categories);
    expect(pace.current).toEqual([0, 100, 100, 120, 120, 120]);
    expect(pace.typical).toHaveLength(31);
    expect(pace.typical?.[1]).toBe(0);
    expect(pace.typical?.[2]).toBe(60);
    expect(pace.typical?.[19]).toBe(100);
    expect(pace.typical?.[30]).toBe(100);
  });

  it("senza storico non stima il solito", () => {
    expect(computeMonthPace([tx("2026-10-02", "-10.00")], [], today, categories).typicalSoFar).toBeNull();
  });

  it("conta nel budget solo le categorie che ne hanno uno", () => {
    const budgets = [{ categoryId: "c1", monthlyAmount: "300.00" }] as Budget[];
    const pace = computeMonthPace([tx("2026-10-02", "-100.00"), tx("2026-10-03", "-50.00", "c2")], budgets, today, categories);
    expect(pace.budgetTotal).toBe(300);
    expect(pace.budgetSpent).toBe(100);
    expect(pace.spentSoFar).toBe(150);
  });

  it("leaves money set aside out of spending and of the usual, but in its own budget", () => {
    const budgets = [{ categoryId: "fund", monthlyAmount: "500.00" }] as Budget[];
    const pace = computeMonthPace([tx("2026-10-02", "-100.00"), tx("2026-10-03", "-400.00", "fund"), tx("2026-09-03", "-60.00"), tx("2026-09-04", "-900.00", "fund")], budgets, today, categories);
    expect(pace).toMatchObject({ spentSoFar: 100, setAsideSoFar: 400, typicalSoFar: 60, budgetSpent: 400 });
    expect(pace.current.at(-1)).toBe(100);
    expect(pace.typical?.at(-1)).toBe(60);
  });
});
