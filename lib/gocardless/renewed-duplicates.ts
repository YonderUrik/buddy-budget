/** The fields that say two bank transactions are the same one when their ids differ. */
export interface TransactionContent {
  externalId?: string | null;
  date: string;
  amount: string;
  rawDescription?: string | null;
}

const contentKey = (row: TransactionContent) => `${row.date}|${Number(row.amount).toFixed(2)}|${row.rawDescription ?? ""}`;

/**
 * Drops fetched transactions that an account already holds under an id the bank no longer returns: after a consent
 * renewal GoCardless can hand the same account back under a new id, and its transaction ids change with it, so the
 * history would otherwise come in twice. Only stored rows whose id is absent from this download count, each one used
 * once: two equal coffees on the same day, both still returned, stay two. `stored` must be limited to the dates the
 * download covers (an old row outside it is absent for that reason alone).
 */
export function dropRenewedDuplicates<T extends TransactionContent>(fetched: T[], stored: TransactionContent[]): { rows: T[]; skipped: number } {
  const fetchedIds = new Set(fetched.map((row) => row.externalId));
  const storedIds = new Set(stored.map((row) => row.externalId));
  const orphans = new Map<string, number>();
  for (const row of stored) {
    if (fetchedIds.has(row.externalId)) continue;
    orphans.set(contentKey(row), (orphans.get(contentKey(row)) ?? 0) + 1);
  }
  if (orphans.size === 0) return { rows: fetched, skipped: 0 };

  const rows: T[] = [];
  let skipped = 0;
  for (const row of fetched) {
    const left = storedIds.has(row.externalId) ? 0 : (orphans.get(contentKey(row)) ?? 0);
    if (left > 0) {
      orphans.set(contentKey(row), left - 1);
      skipped += 1;
    } else {
      rows.push(row);
    }
  }
  return { rows, skipped };
}
