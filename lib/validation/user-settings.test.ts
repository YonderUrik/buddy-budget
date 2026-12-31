import { describe, expect, it } from "vitest";
import { updateUserSettingsSchema } from "./user-settings";

describe("updateUserSettingsSchema", () => {
  it("accetta aggiornamenti parziali validi e toglie gli spazi dal nome", () => {
    expect(updateUserSettingsSchema.parse({ name: "  Anna  " })).toEqual({ name: "Anna" });
    expect(updateUserSettingsSchema.parse({ currency: "CHF", homePage: "/liquidita/conti" })).toEqual({ currency: "CHF", homePage: "/liquidita/conti" });
  });

  it("accepts the Panoramica sections in any order, none, or null for the default page", () => {
    for (const overviewSections of [["goals", "month"], [], null]) expect(updateUserSettingsSchema.parse({ overviewSections })).toEqual({ overviewSections });
  });

  it.each([
    [{}],
    [{ overviewSections: ["month", "month"] }],
    [{ overviewSections: ["net-worth"] }],
    [{ name: "   " }],
    [{ name: "x".repeat(81) }],
    [{ currency: "BTC" }],
    [{ homePage: "/login" }],
    [{ onboardingCompleted: true }],
    [{ deletionScheduledAt: null }],
  ])("rifiuta %j", (input) => {
    expect(updateUserSettingsSchema.safeParse(input).success).toBe(false);
  });
});
