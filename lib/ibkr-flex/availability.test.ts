import { describe, expect, it } from "vitest";
import { ibkrFlexAvailability } from "./availability";

const key = { DATA_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64") };
const closed = { open: false, configured: false };
const available = { open: true, configured: true };

describe("ibkrFlexAvailability", () => {
  it("is closed on the hosted version, open when self-hosted or when the flag opens it", () => {
    expect(ibkrFlexAvailability("a", key)).toEqual(closed);
    expect(ibkrFlexAvailability("a", { ...key, SELF_HOSTED: "true" })).toEqual(available);
    expect(ibkrFlexAvailability("a", { ...key, IBKR_FLEX_CONNECTIONS_OPEN: "true" })).toEqual(available);
  });

  it("while closed, opens only to the listed accounts, by exact id", () => {
    const env = { ...key, IBKR_FLEX_CONNECTIONS_OPEN: "false", IBKR_FLEX_ALLOWED_USER_IDS: " abc , def" };
    expect(ibkrFlexAvailability("abc", env)).toEqual(available);
    expect(ibkrFlexAvailability("def", env)).toEqual(available);
    for (const id of ["ab", "abcd", "", "abc , def"]) expect(ibkrFlexAvailability(id, env)).toEqual(closed);
    expect(ibkrFlexAvailability("", { ...key, IBKR_FLEX_ALLOWED_USER_IDS: "" })).toEqual(closed);
  });

  it("never stores tokens without the encryption key", () => {
    expect(ibkrFlexAvailability("abc", { IBKR_FLEX_ALLOWED_USER_IDS: "abc" })).toEqual({ open: true, configured: false });
  });
});
