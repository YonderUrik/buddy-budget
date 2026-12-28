import { and, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { accounts } from "@/lib/db/schema/accounts";
import { bankAccountLinks, bankConnections } from "@/lib/db/schema/bank-connections";
import { transactions, type NewTransaction } from "@/lib/db/schema/transactions";
import { GoCardlessError, getAccountBalances, getAccountTransactions } from "./client";
import { isRateLimited, recordRateLimit, type RateLimitStore } from "./rate-limit";
import { getFallbackCategoryId } from "@/lib/categorization/fallback";
import { buildRuleResolver, flushRuleHits } from "@/lib/categorization/resolve";
import { categorizeNewMovementsSafely, countStillUncategorized } from "@/lib/categorization/auto-apply";
import { MIN_SYNC_GAP_MS } from "./sync-eligibility";
import { incrementalDateFrom, planFetchWindow, recordFullFetch } from "./fetch-window";
import { dropRenewedDuplicates } from "./renewed-duplicates";
import { extractMerchantName, FALLBACK_TRANSACTION_NAME, type MerchantNameSource } from "@/lib/categorization/merchant-name";
import { logger, recordMerchantNames } from "@/lib/observability";

const MAX_STORED_SYNC_TIMESTAMPS = 4;

/** Righe per singolo INSERT: abbastanza grande da evitare una query per movimento, abbastanza piccolo da dare un avanzamento granulare. */
export const SYNC_INSERT_CHUNK_SIZE = 50;

/** Avanzamento di un sync, notificato a ogni fase e dopo ogni blocco salvato. */
export interface SyncProgress {
  phase: "balance" | "fetching" | "saving";
  total?: number;
  processed?: number;
  inserted?: number;
  categorized?: number;
  uncategorized?: number;
}

export type SyncProgressCallback = (progress: SyncProgress) => Promise<void> | void;

/** L'avanzamento è informativo: un suo errore (es. Redis giù) non deve mai interrompere il sync. */
async function reportProgress(onProgress: SyncProgressCallback | undefined, progress: SyncProgress): Promise<void> {
  if (!onProgress) return;
  try {
    await onProgress(progress);
  } catch (error) {
    logger.warn("gocardless.sync.progress_failed", { error });
  }
}

export interface SyncableLink {
  linkId: string;
  connectionId: string;
  accountId: string;
  externalAccountId: string;
  userId: string;
}

export type SyncResult =
  | {
      status: "synced";
      newTransactionsCount: number;
      categorizedCount: number;
      uncategorizedCount: number;
      balanceUpdated: true;
    }
  | { status: "gocardless-limited" }
  | { status: "expired" };

/**
 * Sincronizza saldo e transazioni di un conto collegato; aggiorna i timestamp o marca la connessione scaduta.
 * Transactions are read from 30 days before the last sync, with the whole history on the first sync and at most once a
 * week (`fetch-window.ts`); `rateLimitStore` also keeps when that full download last happened.
 * `onProgress` (opzionale) riceve le fasi e, durante il salvataggio, i contatori dopo ogni blocco.
 */
export async function syncAccountLink(
  link: SyncableLink,
  rateLimitStore: RateLimitStore,
  onProgress?: SyncProgressCallback
): Promise<SyncResult> {
  if (await isRateLimited(rateLimitStore, link.externalAccountId, "balances")) {
    return { status: "gocardless-limited" };
  }
  if (await isRateLimited(rateLimitStore, link.externalAccountId, "transactions")) {
    return { status: "gocardless-limited" };
  }

  try {
    await reportProgress(onProgress, { phase: "balance" });
    const { balance, rateLimit: balanceRateLimit } = await getAccountBalances(link.externalAccountId);
    if (balanceRateLimit) {
      await recordRateLimit(
        rateLimitStore,
        link.externalAccountId,
        "balances",
        balanceRateLimit.remaining,
        balanceRateLimit.resetSeconds
      );
    }
    await db
      .update(accounts)
      .set({ balance: balance.balanceAmount.amount, updatedAt: new Date() })
      .where(eq(accounts.id, link.accountId));

    await reportProgress(onProgress, { phase: "fetching" });
    const [linkState] = await db
      .select({ lastSyncedAt: bankAccountLinks.lastSyncedAt })
      .from(bankAccountLinks)
      .where(eq(bankAccountLinks.id, link.linkId));
    const lastSyncedAt = linkState?.lastSyncedAt ?? null;
    const window = await planFetchWindow(rateLimitStore, link.externalAccountId, lastSyncedAt);
    const { transactions: bankTransactions, rateLimit: txRateLimit } = await getAccountTransactions(
      link.externalAccountId,
      window.mode === "incremental" ? { dateFrom: window.dateFrom } : {}
    );
    logger.info("gocardless.sync.fetched", { phase: window.mode, total: bankTransactions.length, accountId: link.accountId });
    if (txRateLimit) {
      await recordRateLimit(
        rateLimitStore,
        link.externalAccountId,
        "transactions",
        txRateLimit.remaining,
        txRateLimit.resetSeconds
      );
    }

    const fallbackCategoryId = await getFallbackCategoryId(link.userId);
    const ruleResolver = await buildRuleResolver(link.userId);

    const rows: NewTransaction[] = [];
    const categorizedAt = new Date();
    const nameSourceCounts = new Map<MerchantNameSource, number>();
    const ruleIdByExternalId = new Map<string, string>();
    for (const bankTransaction of bankTransactions) {
      const externalId = bankTransaction.internalTransactionId ?? bankTransaction.transactionId;
      if (!externalId) continue;

      const rawDescription =
        bankTransaction.remittanceInformationUnstructured ??
        (bankTransaction.remittanceInformationUnstructuredArray?.join(" ").trim() || null);
      const isExpense = Number(bankTransaction.transactionAmount.amount) < 0;
      const counterpartyName = (isExpense ? bankTransaction.creditorName : bankTransaction.debtorName)?.trim();
      // Nome che la sync usava prima dell'estrazione: le regole imparate finora sono scritte su di esso,
      // quindi si prova per primo per non far smettere di funzionare quelle già esistenti.
      const legacyDescription = counterpartyName || rawDescription || FALLBACK_TRANSACTION_NAME;
      const extracted = extractMerchantName({ rawText: rawDescription, counterpartyName });
      nameSourceCounts.set(extracted.source, (nameSourceCounts.get(extracted.source) ?? 0) + 1);
      const description = extracted.name;
      const amount = Number(bankTransaction.transactionAmount.amount);
      const resolved =
        ruleResolver.resolve({ description: legacyDescription, amount }) ??
        (description === legacyDescription ? null : ruleResolver.resolve({ description, amount }));
      if (resolved) ruleIdByExternalId.set(externalId, resolved.ruleId);

      rows.push({
        userId: link.userId,
        accountId: link.accountId,
        categoryId: resolved?.categoryId ?? fallbackCategoryId,
        description,
        rawDescription,
        merchantCategoryCode: bankTransaction.merchantCategoryCode?.trim() || null,
        amount: bankTransaction.transactionAmount.amount,
        excludedAmount: (resolved?.excludedAmount ?? 0).toFixed(2),
        ...(resolved ? { categorySource: "regola" as const, categorizedAt } : {}),
        date: bankTransaction.bookingDate,
        source: "auto",
        externalId,
      });
    }

    // The same transactions under new ids (a renewed consent can hand the account back under a new id): not twice.
    let renewedDuplicates = 0;
    if (rows.length > 0) {
      const oldestDate = rows.reduce((oldest, row) => (row.date < oldest ? row.date : oldest), rows[0].date);
      const stored = await db
        .select({
          externalId: transactions.externalId,
          date: transactions.date,
          amount: transactions.amount,
          rawDescription: transactions.rawDescription,
        })
        .from(transactions)
        .where(and(eq(transactions.accountId, link.accountId), eq(transactions.source, "auto"), gte(transactions.date, oldestDate)));
      const deduped = dropRenewedDuplicates(rows, stored);
      renewedDuplicates = deduped.skipped;
      rows.splice(0, rows.length, ...deduped.rows);
      if (renewedDuplicates > 0) {
        logger.info("gocardless.sync.renewed_duplicates_skipped", { count: renewedDuplicates, accountId: link.accountId });
      }
    }

    let newTransactionsCount = 0;
    let categorizedCount = 0;
    let uncategorizedCount = 0;
    // Movimenti nuovi rimasti senza categoria dopo le regole: si ricontano dopo il giro automatico.
    const pendingIds: string[] = [];
    for (const [source, count] of nameSourceCounts) {
      recordMerchantNames(source, count);
      logger.info("gocardless.sync.names_resolved", { nameSource: source, count });
    }

    await reportProgress(onProgress, {
      phase: "saving",
      total: rows.length,
      processed: 0,
      inserted: 0,
      categorized: 0,
      uncategorized: 0,
    });

    // On a full download, new rows booked before the window an incremental sync would have read are transactions the
    // overlap would have missed: logged so SYNC_OVERLAP_DAYS can be checked against real banks.
    const lateBefore = window.mode === "full" && lastSyncedAt ? incrementalDateFrom(lastSyncedAt) : null;
    let lateCount = 0;
    for (let start = 0; start < rows.length; start += SYNC_INSERT_CHUNK_SIZE) {
      const chunk = rows.slice(start, start + SYNC_INSERT_CHUNK_SIZE);
      const insertedRows = await db
        .insert(transactions)
        .values(chunk)
        .onConflictDoNothing({ target: [transactions.accountId, transactions.externalId] })
        .returning({
          id: transactions.id,
          externalId: transactions.externalId,
          categoryId: transactions.categoryId,
          date: transactions.date,
        });

      for (const inserted of insertedRows) {
        newTransactionsCount += 1;
        if (lateBefore && inserted.date < lateBefore) lateCount += 1;
        // hitCount va incrementato solo per righe davvero scritte: GoCardless restituisce una finestra
        // rolling di storico, quindi la stessa transazione (scartata qui da onConflictDoNothing nei sync
        // successivi) non deve gonfiare artificialmente l'utilizzo della regola che l'ha categorizzata.
        const ruleId = inserted.externalId ? ruleIdByExternalId.get(inserted.externalId) : undefined;
        if (ruleId) ruleResolver.recordHit(ruleId);
        if (inserted.categoryId === fallbackCategoryId) {
          uncategorizedCount += 1;
          pendingIds.push(inserted.id);
        } else {
          categorizedCount += 1;
        }
      }

      await reportProgress(onProgress, {
        phase: "saving",
        total: rows.length,
        processed: start + chunk.length,
        inserted: newTransactionsCount,
        categorized: categorizedCount,
        uncategorized: uncategorizedCount,
      });
    }

    if (lateCount > 0) {
      logger.warn("gocardless.sync.late_transactions", { count: lateCount, accountId: link.accountId });
    }
    if (window.mode === "full") await recordFullFetch(rateLimitStore, link.externalAccountId, new Date());
    await flushRuleHits(ruleResolver.appliedRuleIds());
    // Proposte dell'assistente per gli esercenti rimasti senza categoria, poi le sicure (dal 70%) si applicano da sole
    // se l'utente lo ha scelto; le altre restano da confermare in Categorizza.
    // I conteggi del risultato sono quelli dopo il giro: «categorizzati» comprende quelli messi da soli adesso.
    if (uncategorizedCount > 0) {
      await categorizeNewMovementsSafely(link.userId);
      const still = await countStillUncategorized(link.userId, pendingIds);
      categorizedCount += uncategorizedCount - still;
      uncategorizedCount = still;
    }

    const [currentLink] = await db
      .select({ syncTimestamps: bankAccountLinks.syncTimestamps })
      .from(bankAccountLinks)
      .where(eq(bankAccountLinks.id, link.linkId));
    const now = new Date();
    const updatedTimestamps = [now.toISOString(), ...(currentLink?.syncTimestamps ?? [])].slice(
      0,
      MAX_STORED_SYNC_TIMESTAMPS
    );

    await db
      .update(bankAccountLinks)
      .set({
        lastSyncedAt: now,
        syncTimestamps: updatedTimestamps,
        nextSyncEligibleAt: new Date(now.getTime() + MIN_SYNC_GAP_MS),
      })
      .where(eq(bankAccountLinks.id, link.linkId));

    return { status: "synced", newTransactionsCount, categorizedCount, uncategorizedCount, balanceUpdated: true };
  } catch (error) {
    if (error instanceof GoCardlessError && error.status === 401) {
      await db
        .update(bankConnections)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(bankConnections.id, link.connectionId));
      return { status: "expired" };
    }
    throw error;
  }
}
