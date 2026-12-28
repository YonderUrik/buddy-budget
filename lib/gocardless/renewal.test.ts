import { describe, expect, it } from "vitest";
import { planRenewal, type PreviousBankAccount, type SharedBankAccount } from "./renewal";

const shared = (externalAccountId: string, details: SharedBankAccount["details"] = {}): SharedBankAccount => ({ externalAccountId, details });
const previous = (accountId: string, externalAccountId: string, name: string, iban?: string | null): PreviousBankAccount => ({
  accountId,
  externalAccountId,
  name,
  iban,
});

describe("planRenewal", () => {
  it("relinks by itself when the bank hands back the same account id", () => {
    const plan = planRenewal([shared("ext-1")], [previous("acc-1", "ext-1", "Conto Fineco")]);
    expect(plan).toEqual({ matches: [{ externalAccountId: "ext-1", accountId: "acc-1", rule: "same_id" }], complete: true });
  });

  it("recognises a new id by the IBAN, spaces and case aside", () => {
    const plan = planRenewal(
      [shared("ext-new-card", { iban: "IT00X0000000000000000000002" }), shared("ext-new", { iban: "IT60X0542811101000000123456" })],
      [previous("acc-1", "ext-old", "Il mio conto", "it60 x054 2811 1010 0000 0123 456")]
    );
    expect(plan.matches).toEqual([{ externalAccountId: "ext-new", accountId: "acc-1", rule: "iban" }]);
    expect(plan.complete).toBe(true);
  });

  it("recognises a new id by the name the account kept from the bank", () => {
    const plan = planRenewal(
      [shared("ext-a", { name: "Conto Corrente" }), shared("ext-b", { name: "Conto Deposito" })],
      [previous("acc-1", "old-a", "conto corrente"), previous("acc-2", "old-b", "Conto Deposito")]
    );
    expect(plan.matches.map((match) => [match.externalAccountId, match.accountId])).toEqual([
      ["ext-a", "acc-1"],
      ["ext-b", "acc-2"],
    ]);
    expect(plan.complete).toBe(true);
  });

  it("suggests the last account left but asks before relinking it", () => {
    const plan = planRenewal([shared("ext-new", { name: "Conto" })], [previous("acc-1", "ext-old", "Spese di casa", null)]);
    expect(plan.matches).toEqual([{ externalAccountId: "ext-new", accountId: "acc-1", rule: "only_one" }]);
    expect(plan.complete).toBe(false);
  });

  it("leaves ambiguous accounts to the user", () => {
    const plan = planRenewal(
      [shared("ext-a", { name: "Conto" }), shared("ext-b", { name: "Conto" })],
      [previous("acc-1", "old-a", "Conto")]
    );
    expect(plan).toEqual({ matches: [], complete: false });
  });

  it("is not a renewal when nothing was linked from this bank", () => {
    expect(planRenewal([shared("ext-1")], [])).toEqual({ matches: [], complete: false });
  });

  it("is not automatic when one of the previous accounts is missing", () => {
    const plan = planRenewal([shared("ext-1")], [previous("acc-1", "ext-1", "A"), previous("acc-2", "ext-2", "B")]);
    expect(plan.matches).toHaveLength(1);
    expect(plan.complete).toBe(false);
  });
});
