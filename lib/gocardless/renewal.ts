import type { AccountDetails } from "./client";

/** An account the user already syncs from the same bank through an older connection (what a renewal replaces). */
export interface PreviousBankAccount {
  accountId: string;
  /** The account's name in the app (by default the bank's name for it, or its IBAN). */
  name: string;
  externalAccountId: string;
  /** IBAN of the old external account when GoCardless could still tell it (the old consent may be gone). */
  iban?: string | null;
}

export interface SharedBankAccount {
  externalAccountId: string;
  details: AccountDetails;
}

/** How each previous account was recognised among the shared ones, most reliable first (logged, never shown). */
export type RenewalMatchRule = "same_id" | "iban" | "name" | "only_one";

export interface RenewalMatch {
  externalAccountId: string;
  accountId: string;
  rule: RenewalMatchRule;
}

export interface RenewalPlan {
  matches: RenewalMatch[];
  /**
   * Every previous account was found among the shared ones by id, IBAN or name: the renewal can relink them without
   * asking (the user renewed a consent, they did not add a bank). False when there is nothing to renew, something is
   * ambiguous or a pairing rests only on being the last one left (shown as a suggestion instead).
   */
  complete: boolean;
}

const normaliseIban = (iban: string | null | undefined) => iban?.replace(/\s+/g, "").toUpperCase() || null;
const normaliseName = (name: string | null | undefined) => name?.trim().toLowerCase() || null;

/**
 * Pairs the accounts a bank shared in a renewed consent with the accounts the user already syncs from that bank, so a
 * renewal updates the existing accounts instead of creating new ones. Rules, in order, each on what is still unpaired:
 * same GoCardless account id, same IBAN, the account still carries the bank's name or IBAN, and finally one account
 * left on each side. A shared account is never paired twice; an ambiguous case stays unpaired (the user decides).
 */
export function planRenewal(shared: SharedBankAccount[], previous: PreviousBankAccount[]): RenewalPlan {
  const matches: RenewalMatch[] = [];
  const freeShared = new Set(shared.map((account) => account.externalAccountId));
  const freePrevious = new Set(previous.map((account) => account.accountId));
  const pair = (externalAccountId: string, accountId: string, rule: RenewalMatchRule) => {
    matches.push({ externalAccountId, accountId, rule });
    freeShared.delete(externalAccountId);
    freePrevious.delete(accountId);
  };

  const rules: [RenewalMatchRule, (sharedAccount: SharedBankAccount, old: PreviousBankAccount) => boolean][] = [
    ["same_id", (s, old) => s.externalAccountId === old.externalAccountId],
    ["iban", (s, old) => normaliseIban(s.details.iban) !== null && normaliseIban(s.details.iban) === normaliseIban(old.iban)],
    [
      "name",
      (s, old) => {
        const name = normaliseName(old.name);
        return name !== null && (name === normaliseName(s.details.name) || name === normaliseName(s.details.iban));
      },
    ],
  ];
  for (const [rule, same] of rules) {
    for (const old of previous) {
      if (!freePrevious.has(old.accountId)) continue;
      const candidates = shared.filter((s) => freeShared.has(s.externalAccountId) && same(s, old));
      // Two shared accounts fitting the same rule (two accounts named the same): not a safe guess.
      if (candidates.length === 1) pair(candidates[0].externalAccountId, old.accountId, rule);
    }
  }
  if (freePrevious.size === 1 && freeShared.size === 1) pair([...freeShared][0], [...freePrevious][0], "only_one");

  return {
    matches,
    complete: previous.length > 0 && freePrevious.size === 0 && matches.every((match) => match.rule !== "only_one"),
  };
}
