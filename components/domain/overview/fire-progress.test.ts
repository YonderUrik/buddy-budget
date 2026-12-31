import { describe, expect, it } from "vitest";
import { translate } from "@/lib/localization/messages";
import { fireBarPercent, yearsToFireText } from "./fire-progress";

const tr = (source: string, values?: Parameters<typeof translate>[2]) => translate("it", source, values);

describe("fire progress", () => {
  it("stops at 0 and 100", () => {
    expect([fireBarPercent(-0.1), fireBarPercent(0.384), fireBarPercent(2)]).toEqual([0, 38.4, 100]);
  });

  it("says the years in words", () => {
    expect([null, 0, 0.4, 1.2, 11.6].map((y) => yearsToFireText(y, tr))).toEqual([null, "raggiunto", "tra meno di un anno", "tra 1 anno", "tra 12 anni"]);
  });
});
