import { describe, expect, it } from "vitest";
import { getPeriodRange } from "@/lib/calc/expenses";
import { buildMoneyFlow } from "./money-flow";
import { filterFlowMovements } from "./flow-movements";

const categories = [
  { id: "shopping", type: "voluta", isFallback: false },
  { id: "dining", type: "voluta", isFallback: false },
  { id: "rent", type: "dovuta", isFallback: false },
  { id: "fallback", type: "voluta", isFallback: true },
] as const;

const movements = [
  { id: "shopping", categoryId: "shopping", date: "2026-10-01", amount: "-30" },
  { id: "dining", categoryId: "dining", date: "2026-10-31", amount: "-20" },
  { id: "rent", categoryId: "rent", date: "2026-10-02", amount: "-500" },
  { id: "refund", categoryId: "shopping", date: "2026-10-02", amount: "20" },
  { id: "salary", categoryId: "salary", date: "2026-10-31", amount: "1000" },
  { id: "fallback", categoryId: "fallback", date: "2026-10-02", amount: "-20" },
  { id: "prior-month", categoryId: "shopping", date: "2026-09-30", amount: "-20" },
  { id: "next-month", categoryId: "salary", date: "2026-11-01", amount: "1000" },
];

const range = getPeriodRange("mese", new Date(2026, 9, 15));
const flow = buildMoneyFlow(
  [{ id: "salary", name: "Salary", amount: 1000 }, { id: "shopping", name: "Refund", amount: 20 }],
  [{
    key: "voluta",
    label: "Wants",
    color: "currentColor",
    amount: 60,
    categories: [
      { id: "shopping", name: "Shopping", amount: 40 },
      { id: "dining", name: "Dining", amount: 20 },
    ],
  }],
);

describe("movement drill-down from the money flow", () => {
  it.each([
    ["group:voluta", { kind: "group", groupKey: "voluta" }],
    ["income", { kind: "income" }],
    ["source:shopping", { kind: "income", categoryId: "shopping" }],
    ["category:shopping", { kind: "expense", categoryId: "shopping" }],
  ])("identifies which movements to open for %s", (nodeId, expected) => {
    expect(flow.nodes.find(({ id }) => id === nodeId)?.movementTarget).toEqual(expected);
  });

  it.each([
    ["group:voluta", ["shopping", "dining"]],
    ["income", ["refund", "salary"]],
    ["source:shopping", ["refund"]],
    ["category:shopping", ["shopping"]],
  ])("returns only movements for %s inside the selected period", (nodeId, expected) => {
    const target = flow.nodes.find(({ id }) => id === nodeId)!.movementTarget!;
    expect(filterFlowMovements(movements, categories, { target, range }).map(({ id }) => id)).toEqual(expected);
  });

  it("does not offer a movement list for synthetic savings or income with no income movements", () => {
    expect(flow.nodes.find(({ id }) => id === "saved")?.movementTarget).toBeUndefined();
    const deficit = buildMoneyFlow([], [{ key: "dovuta", label: "Needs", color: "currentColor", amount: 50, categories: [] }]);
    expect(deficit.nodes.find(({ id }) => id === "income")?.movementTarget).toBeUndefined();
  });
});
