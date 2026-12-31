import { describe, expect, it } from "vitest";
import { monotonePath, niceTicks, spreadLabels } from "./line-geometry";

describe("monotonePath", () => {
  it("draws a flat line flat and a single point as a move", () => {
    expect(monotonePath([[0, 5], [3, 5]])).toBe("M0 5C1 5 2 5 3 5");
    expect(monotonePath([[4, 2]])).toBe("M4 2");
    expect(monotonePath([])).toBe("");
  });

  it("keeps control points inside the values around a peak", () => {
    const numbers = monotonePath([[0, 10], [10, 0], [20, 10]]).match(/-?[\d.]+/g)!.map(Number);
    const ys = numbers.filter((_, i) => i % 2 === 1);
    expect(Math.min(...ys)).toBe(0);
    expect(Math.max(...ys)).toBe(10);
  });
});

describe("niceTicks", () => {
  it("gives round values inside the range", () => {
    expect(niceTicks(0, 78_000, 4)).toEqual([0, 20_000, 40_000, 60_000]);
    expect(niceTicks(65_200, 69_900, 5)).toEqual([66_000, 67_000, 68_000, 69_000]);
    expect(niceTicks(-12_000, 30_000, 5)).toEqual([-10_000, 0, 10_000, 20_000, 30_000]);
  });

  it("has nothing to say about an empty range", () => {
    expect(niceTicks(5, 5, 4)).toEqual([]);
  });
});

describe("spreadLabels", () => {
  it("leaves labels alone when there is room", () => {
    expect(spreadLabels([80, 10], 20, 0, 100)).toEqual([80, 10]);
  });

  it("separates overlapping labels keeping their order and the bounds", () => {
    const out = spreadLabels([95, 96, 40], 20, 0, 100);
    expect(out).toEqual([80, 100, 40]);
    const crowded = spreadLabels([50, 50, 50], 20, 0, 100);
    expect([...crowded].sort((a, b) => a - b)).toEqual([50, 70, 90]);
  });
});
