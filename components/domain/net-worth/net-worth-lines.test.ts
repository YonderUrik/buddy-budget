import { describe, expect, it } from "vitest";
import { buildNetWorthLines } from "./net-worth-lines";

const point = (byClass: Record<string, number>) => ({ date: "2026-01-01", label: "", value: Object.values(byClass).reduce((a, b) => a + b, 0), byClass, isEstimated: false });

describe("buildNetWorthLines", () => {
  it("draws one line per type with the net worth on top and debts as a positive amount", () => {
    const lines = buildNetWorthLines([point({ liquidita: 10, debiti: -4 }), point({ liquidita: 12, investimenti: 5, debiti: -3 })]);
    expect(lines.map((l) => [l.key, l.values, l.dotted])).toEqual([
      ["liquidita", [10, 12], false],
      ["investimenti", [0, 5], false],
      ["debiti", [4, 3], true],
      ["netto", [6, 14], false],
    ]);
  });

  it("leaves out a type that is zero for the whole period", () => {
    expect(buildNetWorthLines([point({ liquidita: 10, investimenti: 0, previdenza: 2 })]).map((l) => l.key)).toEqual(["liquidita", "previdenza", "netto"]);
  });

  it("has only the net worth when there is one type and no debts", () => {
    expect(buildNetWorthLines([point({ liquidita: 10, debiti: 0 })]).map((l) => l.key)).toEqual(["netto"]);
    expect(buildNetWorthLines([]).map((l) => l.key)).toEqual(["netto"]);
  });
});
