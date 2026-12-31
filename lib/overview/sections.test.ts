import { describe, expect, it } from "vitest";
import { layoutOverviewSections, moveOverviewSection, OVERVIEW_SECTION_IDS, parseOverviewSections, resolveOverviewSections, toggleOverviewSection } from "./sections";

const available = new Set(OVERVIEW_SECTION_IDS);

describe("overview sections", () => {
  it("reads saved ids in their order, dropping unknown and repeated ones", () => {
    expect(parseOverviewSections(["goals", "gone", "month", "goals"])).toEqual(["goals", "month"]);
    expect(parseOverviewSections([])).toEqual([]);
    expect(parseOverviewSections(null)).toBeNull();
  });

  it("shows the default page until the user chooses, without investments for whoever has none", () => {
    expect(resolveOverviewSections(null, { hasInvestments: true, available })).toEqual(["month", "investments", "accounts"]);
    expect(resolveOverviewSections(null, { hasInvestments: false, available })).toEqual(["month", "accounts"]);
    expect(resolveOverviewSections(["investments"], { hasInvestments: false, available })).toEqual(["investments"]);
    expect(resolveOverviewSections([], { hasInvestments: true, available })).toEqual([]);
  });

  it("leaves out the sections the country does not have", () => {
    expect(resolveOverviewSections(["fire", "month"], { hasInvestments: true, available: new Set(["month"] as const) })).toEqual(["month"]);
  });

  it("adds at the end, takes off and moves", () => {
    expect(toggleOverviewSection(["month"], "goals")).toEqual(["month", "goals"]);
    expect(toggleOverviewSection(["month", "goals"], "month")).toEqual(["goals"]);
    expect(moveOverviewSection(["month", "goals", "fire"], "fire", 0)).toEqual(["fire", "month", "goals"]);
    expect(moveOverviewSection(["month", "goals"], "month", 2)).toEqual(["month", "goals"]);
    expect(moveOverviewSection(["month", "goals"], "month", -1)).toEqual(["month", "goals"]);
  });

  it("puts one tall or two short sections beside the chart", () => {
    expect(layoutOverviewSections(["month", "accounts", "dues"])).toEqual({ side: ["month"], rest: ["accounts", "dues"] });
    expect(layoutOverviewSections(["accounts", "dues", "month"])).toEqual({ side: ["accounts", "dues"], rest: ["month"] });
    expect(layoutOverviewSections(["accounts", "month"])).toEqual({ side: ["accounts"], rest: ["month"] });
    expect(layoutOverviewSections([])).toEqual({ side: [], rest: [] });
  });
});
