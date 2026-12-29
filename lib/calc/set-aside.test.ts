import { describe, expect, it } from "vitest";
import { makeCategory, makeTransaction } from "@/lib/notifications/fixtures.test-util";
import { computeSetAside, withoutSetAside } from "./set-aside";

const categories = [
  makeCategory({ id: "food" }),
  makeCategory({ id: "fund", type: "futuro" }),
  makeCategory({ id: "todo", type: "futuro", isFallback: true }),
];
const october = { from: new Date(2026, 9, 1), to: new Date(2026, 9, 31) };
const transactions = [
  makeTransaction({ amount: "-50.00", date: "2026-10-02", categoryId: "food" }),
  makeTransaction({ amount: "-300.00", excludedAmount: "-100.00", date: "2026-10-03", categoryId: "fund" }),
  makeTransaction({ amount: "-300.00", date: "2026-09-30", categoryId: "fund" }),
  makeTransaction({ amount: "80.00", date: "2026-10-04", categoryId: "fund" }),
  makeTransaction({ amount: "-10.00", date: "2026-10-05", categoryId: "todo" }),
];

describe("money set aside", () => {
  it("drops only the outflows of «Te futuro», never the fallback category or money coming in", () => {
    expect(withoutSetAside(transactions, categories).map((t) => t.amount)).toEqual(["-50.00", "80.00", "-10.00"]);
  });

  it("adds up the outflows of the range net of «Dividi»", () => {
    expect(computeSetAside(transactions, categories, october)).toBe(200);
  });

  it("keeps everything when no category sets money aside", () => {
    expect(withoutSetAside(transactions, [categories[0]])).toEqual(transactions);
    expect(computeSetAside(transactions, [categories[0]], october)).toBe(0);
  });
});
