import { describe, expect, it } from "vitest";
import { dropRenewedDuplicates } from "./renewed-duplicates";

const row = (externalId: string, date: string, amount: string, rawDescription: string | null = "BAR") => ({
  externalId,
  date,
  amount,
  rawDescription,
});

describe("dropRenewedDuplicates", () => {
  it("skips transactions already stored under the ids of the old consent", () => {
    const { rows, skipped } = dropRenewedDuplicates(
      [row("new-1", "2026-12-01", "-3.50"), row("new-2", "2026-12-02", "-10.00", "SPESA"), row("new-3", "2026-12-20", "-1.20")],
      [row("old-1", "2026-12-01", "-3.5"), row("old-2", "2026-12-02", "-10", "SPESA")]
    );
    expect(rows.map((r) => r.externalId)).toEqual(["new-3"]);
    expect(skipped).toBe(2);
  });

  it("keeps two equal transactions when the bank still returns the stored one", () => {
    const { rows, skipped } = dropRenewedDuplicates(
      [row("id-1", "2026-12-01", "-1.20"), row("id-2", "2026-12-01", "-1.20")],
      [row("id-1", "2026-12-01", "-1.20")]
    );
    expect(rows.map((r) => r.externalId)).toEqual(["id-1", "id-2"]);
    expect(skipped).toBe(0);
  });

  it("uses each stored transaction once", () => {
    const { rows } = dropRenewedDuplicates(
      [row("new-1", "2026-12-01", "-1.20"), row("new-2", "2026-12-01", "-1.20")],
      [row("old-1", "2026-12-01", "-1.20")]
    );
    expect(rows.map((r) => r.externalId)).toEqual(["new-2"]);
  });
});
