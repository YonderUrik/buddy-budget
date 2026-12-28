import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { client, db } from "@/lib/db/client";
import { authUser } from "@/lib/db/schema/auth";
import { accounts } from "@/lib/db/schema/accounts";
import { bankAccountLinks, bankConnections } from "@/lib/db/schema/bank-connections";
import { categories } from "@/lib/db/schema/categories";
import { categorizationRules } from "@/lib/db/schema/categorization-rules";
import { transactions } from "@/lib/db/schema/transactions";
import { MIN_SYNC_GAP_MS } from "./sync-eligibility";
import { fullFetchKey } from "./fetch-window";
import { logger } from "@/lib/observability";
import type { RateLimitStore } from "./rate-limit";

vi.mock("@/lib/gocardless/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/gocardless/client")>();
  return { ...actual, getAccountBalances: vi.fn(), getAccountTransactions: vi.fn() };
});

import { getAccountBalances, getAccountTransactions, GoCardlessError } from "./client";
import { SYNC_INSERT_CHUNK_SIZE, syncAccountLink, type SyncableLink, type SyncProgress } from "./sync";

function createMemoryStore(): RateLimitStore {
  const map = new Map<string, string>();
  return {
    async get(key) {
      return map.get(key) ?? null;
    },
    async set(key, value) {
      map.set(key, value);
    },
  };
}

function mockBankResponses(count: number) {
  vi.mocked(getAccountBalances).mockResolvedValue({
    balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
    rateLimit: null,
  });
  vi.mocked(getAccountTransactions).mockResolvedValue({
    transactions: Array.from({ length: count }, (_, index) => ({
      internalTransactionId: `bulk-${index}`,
      transactionAmount: { amount: "-1.00", currency: "EUR" },
      remittanceInformationUnstructured: `Movimento ${index}`,
      bookingDate: "2026-07-01",
    })),
    rateLimit: null,
  });
}

describe("syncAccountLink", () => {
  let userId: string;
  let link: SyncableLink;
  // Un utente per test: vanno cancellati tutti, altrimenti i loro link restano e scheduler.test.ts li trova "dovuti".
  const createdUserIds: string[] = [];

  beforeEach(async () => {
    const testId = `test-sync-${crypto.randomUUID()}`;
    const [user] = await db
      .insert(authUser)
      .values({
        id: testId,
        name: "Test Sync",
        email: `test-sync-${Date.now()}@example.com`,
        emailVerified: false,
        currency: "EUR",
      })
      .returning();
    userId = user.id;
    createdUserIds.push(userId);

    const [account] = await db
      .insert(accounts)
      .values({ userId, name: "Conto Auto", type: "Conto corrente", balance: "0", source: "auto" })
      .returning();
    const [connection] = await db
      .insert(bankConnections)
      .values({ userId, institutionId: "INST_1", institutionName: "Banca Test", status: "linked" })
      .returning();
    const [linkRow] = await db
      .insert(bankAccountLinks)
      .values({ connectionId: connection.id, accountId: account.id, externalAccountId: "ext-1" })
      .returning();

    link = {
      linkId: linkRow.id,
      connectionId: connection.id,
      accountId: account.id,
      externalAccountId: "ext-1",
      userId,
    };

    vi.mocked(getAccountBalances).mockReset();
    vi.mocked(getAccountTransactions).mockReset();
  });

  afterEach(async () => {
    await db.delete(authUser).where(inArray(authUser.id, createdUserIds));
    createdUserIds.length = 0;
  });

  afterAll(async () => {
    await client.end();
  });

  it("after a renewal under new ids, does not import the stored history twice", async () => {
    const bankTransaction = (id: string, amount: string, text: string, date: string) => ({
      internalTransactionId: id,
      transactionAmount: { amount, currency: "EUR" },
      remittanceInformationUnstructured: text,
      bookingDate: date,
    });
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValueOnce({
      transactions: [bankTransaction("old-1", "-20.00", "Supermercato", "2026-07-01"), bankTransaction("old-2", "-4.50", "Bar", "2026-07-02")],
      rateLimit: null,
    });
    await syncAccountLink(link, createMemoryStore());

    // The renewed consent hands the same account back under a new id: every transaction id changes too.
    const renewed = { ...link, externalAccountId: "ext-renewed" };
    await db.update(bankAccountLinks).set({ externalAccountId: "ext-renewed", lastSyncedAt: null }).where(eq(bankAccountLinks.id, link.linkId));
    vi.mocked(getAccountTransactions).mockResolvedValueOnce({
      transactions: [
        bankTransaction("new-1", "-20.00", "Supermercato", "2026-07-01"),
        bankTransaction("new-2", "-4.50", "Bar", "2026-07-02"),
        bankTransaction("new-3", "-4.50", "Bar", "2026-07-03"),
      ],
      rateLimit: null,
    });
    const result = await syncAccountLink(renewed, createMemoryStore());
    expect(result).toMatchObject({ status: "synced", newTransactionsCount: 1 });
    const stored = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(stored.map((row) => row.externalId).sort()).toEqual(["new-3", "old-1", "old-2"]);
  });

  it("aggiorna saldo, importa transazioni e conta il risultato come non categorizzato (fallback)", async () => {
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "150.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: { remaining: 3, resetSeconds: 3600 },
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-1",
          transactionAmount: { amount: "-20.00", currency: "EUR" },
          remittanceInformationUnstructured: "Supermercato",
          bookingDate: "2026-07-01",
        },
      ],
      rateLimit: { remaining: 3, resetSeconds: 3600 },
    });

    const result = await syncAccountLink(link, createMemoryStore());
    expect(result).toEqual({
      status: "synced",
      newTransactionsCount: 1,
      categorizedCount: 0,
      uncategorizedCount: 1,
      balanceUpdated: true,
    });

    const [account] = await db.select().from(accounts).where(eq(accounts.id, link.accountId));
    expect(account.balance).toBe("150.00");

    const storedTransactions = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(storedTransactions).toHaveLength(1);
    expect(storedTransactions[0].externalId).toBe("tx-1");
    expect(storedTransactions[0].amount).toBe("-20.00");
  });

  it("usa il creditorName (nome noto normalizzato) come description su una spesa (importo negativo), salvando il testo grezzo in rawDescription", async () => {
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-creditor",
          transactionAmount: { amount: "-20.00", currency: "EUR" },
          remittanceInformationUnstructured: "PAGAMENTO POS ESSELUNGA VIA ROMA COD.4471",
          creditorName: "ESSELUNGA SPA",
          bookingDate: "2026-07-01",
        },
      ],
      rateLimit: null,
    });

    await syncAccountLink(link, createMemoryStore());

    const [stored] = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(stored.description).toBe("Esselunga");
    expect(stored.rawDescription).toBe("PAGAMENTO POS ESSELUNGA VIA ROMA COD.4471");
  });

  it("senza controparte estrae il nome dal testo grezzo e salva l'MCC della banca", async () => {
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-extracted",
          transactionAmount: { amount: "-12.50", currency: "EUR" },
          remittanceInformationUnstructured: "PAGAMENTO POS 4532 SUMUP *BAR ROSSI MILANO IT 12/09",
          merchantCategoryCode: "5814",
          bookingDate: "2026-07-01",
        },
      ],
      rateLimit: null,
    });

    await syncAccountLink(link, createMemoryStore());

    const [stored] = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(stored.description).toBe("Bar Rossi Milano");
    expect(stored.rawDescription).toBe("PAGAMENTO POS 4532 SUMUP *BAR ROSSI MILANO IT 12/09");
    expect(stored.merchantCategoryCode).toBe("5814");
  });

  it("usa debtorName come description su un'entrata (importo positivo)", async () => {
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-debtor",
          transactionAmount: { amount: "500.00", currency: "EUR" },
          remittanceInformationUnstructured: "BONIFICO RIF.998877",
          debtorName: "MARIO ROSSI SRL",
          bookingDate: "2026-07-01",
        },
      ],
      rateLimit: null,
    });

    await syncAccountLink(link, createMemoryStore());

    const [stored] = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(stored.description).toBe("MARIO ROSSI SRL");
    expect(stored.rawDescription).toBe("BONIFICO RIF.998877");
  });

  it("senza creditorName/debtorName ricade sulla descrizione grezza, con rawDescription uguale a description", async () => {
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-no-merchant",
          transactionAmount: { amount: "-8.00", currency: "EUR" },
          remittanceInformationUnstructured: "Supermercato",
          bookingDate: "2026-07-01",
        },
      ],
      rateLimit: null,
    });

    await syncAccountLink(link, createMemoryStore());

    const [stored] = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(stored.description).toBe("Supermercato");
    expect(stored.rawDescription).toBe("Supermercato");
  });

  it("senza nessun campo testuale ricade su 'Movimento bancario', con rawDescription null", async () => {
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-empty",
          transactionAmount: { amount: "-3.00", currency: "EUR" },
          bookingDate: "2026-07-01",
        },
      ],
      rateLimit: null,
    });

    await syncAccountLink(link, createMemoryStore());

    const [stored] = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(stored.description).toBe("Movimento bancario");
    expect(stored.rawDescription).toBeNull();
  });

  it("distingue le transazioni categorizzate da una regola da quelle finite nel fallback", async () => {
    const [category] = await db.insert(categories).values({ userId, name: "Spesa", type: "voluta" }).returning();
    await db.insert(categorizationRules).values({
      userId,
      matchType: "merchant",
      pattern: "supermercato",
      categoryId: category.id,
    });

    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-cat",
          transactionAmount: { amount: "-15.00", currency: "EUR" },
          remittanceInformationUnstructured: "Supermercato",
          bookingDate: "2026-07-02",
        },
        {
          internalTransactionId: "tx-fallback",
          transactionAmount: { amount: "-5.00", currency: "EUR" },
          remittanceInformationUnstructured: "Sconosciuto",
          bookingDate: "2026-07-02",
        },
      ],
      rateLimit: null,
    });

    const result = await syncAccountLink(link, createMemoryStore());
    expect(result).toEqual({
      status: "synced",
      newTransactionsCount: 2,
      categorizedCount: 1,
      uncategorizedCount: 1,
      balanceUpdated: true,
    });
  });

  it("non incrementa hitCount di una regola per una transazione già importata in un sync precedente", async () => {
    const [category] = await db.insert(categories).values({ userId, name: "Spesa", type: "voluta" }).returning();
    const [rule] = await db
      .insert(categorizationRules)
      .values({ userId, matchType: "merchant", pattern: "supermercato", categoryId: category.id })
      .returning();

    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-hit-once",
          transactionAmount: { amount: "-15.00", currency: "EUR" },
          remittanceInformationUnstructured: "Supermercato",
          bookingDate: "2026-07-02",
        },
      ],
      rateLimit: null,
    });

    // Primo sync: la transazione è nuova, la regola deve contare un hit.
    await syncAccountLink(link, createMemoryStore());
    const [afterFirst] = await db.select().from(categorizationRules).where(eq(categorizationRules.id, rule.id));
    expect(afterFirst.hitCount).toBe(1);

    // Secondo sync: GoCardless ripropone la stessa transazione (finestra rolling di storico), ma
    // l'insert viene scartato da onConflictDoNothing — non deve essere un secondo hit.
    await syncAccountLink(link, createMemoryStore());
    const [afterSecond] = await db.select().from(categorizationRules).where(eq(categorizationRules.id, rule.id));
    expect(afterSecond.hitCount).toBe(1);
  });

  it("è idempotente: un secondo sync con la stessa transazione non la riconta come nuova", async () => {
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "150.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [
        {
          internalTransactionId: "tx-1",
          transactionAmount: { amount: "-20.00", currency: "EUR" },
          remittanceInformationUnstructured: "Supermercato",
          bookingDate: "2026-07-01",
        },
      ],
      rateLimit: null,
    });

    await syncAccountLink(link, createMemoryStore());
    const secondResult = await syncAccountLink(link, createMemoryStore());

    expect(secondResult).toEqual({
      status: "synced",
      newTransactionsCount: 0,
      categorizedCount: 0,
      uncategorizedCount: 0,
      balanceUpdated: true,
    });
    const storedTransactions = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(storedTransactions).toHaveLength(1);
  });

  it("su 401 marca la connessione come 'expired' e ritorna status 'expired'", async () => {
    vi.mocked(getAccountBalances).mockRejectedValue(new GoCardlessError("unauthorized", 401));

    const result = await syncAccountLink(link, createMemoryStore());
    expect(result).toEqual({ status: "expired" });

    const [connection] = await db.select().from(bankConnections).where(eq(bankConnections.id, link.connectionId));
    expect(connection.status).toBe("expired");
  });

  it("aggiorna lastSyncedAt/syncTimestamps/nextSyncEligibleAt dopo un sync riuscito", async () => {
    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "50.00", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({ transactions: [], rateLimit: null });

    const before = Date.now();
    await syncAccountLink(link, createMemoryStore());

    const [updatedLink] = await db.select().from(bankAccountLinks).where(eq(bankAccountLinks.id, link.linkId));
    expect(updatedLink.lastSyncedAt).not.toBeNull();
    expect(updatedLink.syncTimestamps).toHaveLength(1);
    expect(new Date(updatedLink.syncTimestamps[0]).getTime()).toBeGreaterThanOrEqual(before);
    expect(updatedLink.nextSyncEligibleAt.getTime()).toBeGreaterThanOrEqual(before + MIN_SYNC_GAP_MS);
  });

  it("mantiene solo gli ultimi 4 timestamp di sync", async () => {
    await db
      .update(bankAccountLinks)
      .set({
        syncTimestamps: [4, 8, 12, 16].map((h) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString()),
      })
      .where(eq(bankAccountLinks.id, link.linkId));

    vi.mocked(getAccountBalances).mockResolvedValue({
      balance: { balanceAmount: { amount: "0", currency: "EUR" }, balanceType: "interimAvailable" },
      rateLimit: null,
    });
    vi.mocked(getAccountTransactions).mockResolvedValue({ transactions: [], rateLimit: null });

    await syncAccountLink(link, createMemoryStore());

    const [updatedLink] = await db.select().from(bankAccountLinks).where(eq(bankAccountLinks.id, link.linkId));
    expect(updatedLink.syncTimestamps).toHaveLength(4);
  });

  it("importa a blocchi e notifica l'avanzamento con processed cumulativo", async () => {
    expect(SYNC_INSERT_CHUNK_SIZE).toBe(50);
    mockBankResponses(120);
    const progress: SyncProgress[] = [];

    const result = await syncAccountLink(link, createMemoryStore(), (p) => {
      progress.push(p);
    });

    expect(result).toMatchObject({ status: "synced", newTransactionsCount: 120, uncategorizedCount: 120 });
    expect(progress.map((p) => p.phase)).toEqual(["balance", "fetching", "saving", "saving", "saving", "saving"]);
    expect(progress.filter((p) => p.phase === "saving").map((p) => p.processed)).toEqual([0, 50, 100, 120]);
    expect(progress.at(-1)).toEqual({
      phase: "saving",
      total: 120,
      processed: 120,
      inserted: 120,
      categorized: 0,
      uncategorized: 120,
    });

    const stored = await db.select().from(transactions).where(eq(transactions.accountId, link.accountId));
    expect(stored).toHaveLength(120);
  });

  it("in un resync conta come elaborate anche le righe già presenti, ma come nuove solo quelle inserite", async () => {
    mockBankResponses(60);
    await syncAccountLink(link, createMemoryStore());

    mockBankResponses(61);
    const progress: SyncProgress[] = [];
    const result = await syncAccountLink(link, createMemoryStore(), (p) => {
      progress.push(p);
    });

    expect(result).toMatchObject({ status: "synced", newTransactionsCount: 1 });
    expect(progress.at(-1)).toMatchObject({ total: 61, processed: 61, inserted: 1 });
  });

  it("un errore nella callback di avanzamento non interrompe il sync", async () => {
    mockBankResponses(3);
    const result = await syncAccountLink(link, createMemoryStore(), () => {
      throw new Error("Redis giù");
    });
    expect(result).toMatchObject({ status: "synced", newTransactionsCount: 3 });
  });

  describe("finestra delle transazioni", () => {
    const lastSync = new Date("2026-07-20T10:00:00Z");

    async function setLastSyncedAt(value: Date) {
      await db.update(bankAccountLinks).set({ lastSyncedAt: value }).where(eq(bankAccountLinks.id, link.linkId));
    }

    it("al primo sync scarica tutto lo storico e ricorda il giro completo", async () => {
      mockBankResponses(1);
      const store = createMemoryStore();
      await syncAccountLink(link, store);
      expect(getAccountTransactions).toHaveBeenCalledWith("ext-1", {});
      expect(await store.get(fullFetchKey("ext-1"))).not.toBeNull();
    });

    it("dopo un giro completo recente legge da 30 giorni prima dell'ultimo sync", async () => {
      mockBankResponses(1);
      const store = createMemoryStore();
      await store.set(fullFetchKey("ext-1"), String(Date.now()), 3600);
      await setLastSyncedAt(lastSync);
      await syncAccountLink(link, store);
      expect(getAccountTransactions).toHaveBeenCalledWith("ext-1", { dateFrom: "2026-06-20" });
    });

    it("senza traccia del giro completo (scaduta o Redis svuotato) riscarica tutto e segnala i movimenti arrivati tardi", async () => {
      const warn = vi.spyOn(logger, "warn");
      vi.mocked(getAccountBalances).mockResolvedValue({
        balance: { balanceAmount: { amount: "100.00", currency: "EUR" }, balanceType: "interimAvailable" },
        rateLimit: null,
      });
      vi.mocked(getAccountTransactions).mockResolvedValue({
        transactions: [
          // Contabilizzato prima della finestra incrementale (20/06): un sync incrementale non l'avrebbe visto.
          { internalTransactionId: "late-1", transactionAmount: { amount: "-5.00", currency: "EUR" }, bookingDate: "2026-06-01" },
          { internalTransactionId: "recent-1", transactionAmount: { amount: "-5.00", currency: "EUR" }, bookingDate: "2026-07-19" },
        ],
        rateLimit: null,
      });
      await setLastSyncedAt(lastSync);
      const result = await syncAccountLink(link, createMemoryStore());
      expect(getAccountTransactions).toHaveBeenCalledWith("ext-1", {});
      expect(result).toMatchObject({ status: "synced", newTransactionsCount: 2 });
      expect(warn).toHaveBeenCalledWith("gocardless.sync.late_transactions", expect.objectContaining({ count: 1 }));
      warn.mockRestore();
    });
  });
});
