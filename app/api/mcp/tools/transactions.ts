import { z } from "zod";
import { GET as listTransactions, POST as createTransaction } from "@/app/api/transactions/route";
import { DELETE as deleteTransaction, GET as getTransaction, PATCH as updateTransaction } from "@/app/api/transactions/[id]/route";
import { POST as applyCategories } from "@/app/api/transactions/categorize-apply/route";
import { POST as applySafeCategories } from "@/app/api/transactions/categorize-auto/route";
import { GET as listUncategorized } from "@/app/api/transactions/categorize-suggestions/route";
import { GET as previewRecategorize, POST as recategorize } from "@/app/api/transactions/recategorize/route";
import { POST as undoRecategorize } from "@/app/api/transactions/recategorize/undo/route";
import { TRANSACTION_PAGE_MAX } from "@/lib/liquidity/transactions-list";
import { recategorizeApplySchema, recategorizeUndoSchema } from "@/lib/validation/categorization-rules";
import { createTransactionSchema, updateTransactionSchema } from "@/lib/validation/transactions";
import { deleteTool, mapResult, readTool, writeTool, type AppTool } from "./define";

const id = z.uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("YYYY-MM-DD");
/** Transactions one call can categorize: the app writes them in a single database transaction. */
const MAX_CATEGORIZED_PER_CALL = 500;
const MAX_GROUPS_PER_PAGE = 100;

const categorizeInput = z.object({
  groups: z
    .array(
      z
        .object({
          transactionIds: z.array(id).min(1).max(MAX_CATEGORIZED_PER_CALL),
          categoryId: id,
          excludedPercentage: z.number().min(0).max(1).default(0).describe("Share of the amount left out of spending (0-1), for shared expenses."),
          createRule: z.boolean().default(false).describe("Also remember the choice: future transactions of this merchant get the category by themselves."),
          merchantKey: z.string().trim().min(1).optional().describe("From list_uncategorized; needed with createRule."),
        })
        .refine((group) => !group.createRule || group.merchantKey, { message: "createRule needs merchantKey", path: ["merchantKey"] }),
    )
    .min(1)
    .refine((groups) => groups.reduce((sum, group) => sum + group.transactionIds.length, 0) <= MAX_CATEGORIZED_PER_CALL, `At most ${MAX_CATEGORIZED_PER_CALL} transactions per call`),
});

/** Bank and hand-typed transactions, and their categories. */
export const transactionTools: AppTool[] = [
  readTool({
    name: "list_transactions",
    title: "Transactions",
    description: "The user's transactions, newest first, with their ids. Negative amounts are money out. Pass nextCursor as cursor for the next page.",
    input: z.object({
      from: day.optional(),
      to: day.optional(),
      type: z.enum(["uscita", "entrata", "tutte"]).default("tutte").describe("uscita = money out, entrata = money in, tutte = both"),
      accountId: id.optional(),
      categoryId: id.optional(),
      search: z.string().max(200).optional().describe("Words in the description or the note"),
      uncategorizedOnly: z.boolean().default(false),
      limit: z.number().int().min(1).max(TRANSACTION_PAGE_MAX).default(50),
      cursor: z.string().optional(),
    }),
    run: ({ search, uncategorizedOnly, ...query }, { call }) =>
      call({ handler: listTransactions, method: "GET", path: "/api/transactions", query: { ...query, q: search, uncategorized: uncategorizedOnly ? 1 : undefined } }),
  }),
  readTool({
    name: "get_transaction",
    title: "Transaction detail",
    description: "One transaction with its account, origin, note, who chose its category and the same merchant over the last year.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: getTransaction, method: "GET", path: `/api/transactions/${args.id}`, params: args }),
  }),
  writeTool({
    name: "create_transaction",
    title: "Add a transaction",
    description: "Adds a transaction to a manual account (not to a linked one) and moves its balance. The amount is positive: the sign comes from the category, or from direction for a transfer category.",
    input: createTransactionSchema,
    run: (body, { call }) => call({ handler: createTransaction, method: "POST", path: "/api/transactions", body }),
  }),
  writeTool({
    name: "update_transaction",
    title: "Change a transaction",
    description: "Changes the category, note or excludedAmount (part left out of spending, for shared expenses) of a transaction; description, amount and date only of a hand-typed one. For many transactions use categorize_transactions.",
    input: z.object({ id, ...updateTransactionSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateTransaction, method: "PATCH", path: `/api/transactions/${id}`, params: { id }, body }),
  }),
  deleteTool({
    name: "delete_transaction",
    title: "Delete a transaction",
    description: "Deletes a hand-typed transaction and takes its amount back out of the balance. Transactions from a bank cannot be deleted.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteTransaction, method: "DELETE", path: `/api/transactions/${args.id}`, params: args }),
  }),
  readTool({
    name: "list_uncategorized",
    title: "Transactions to categorize",
    description: "Transactions without a category, grouped by merchant, with a suggested category when there is one. Use the ids and merchantKey (field key) with categorize_transactions.",
    input: z.object({ offset: z.number().int().min(0).default(0), limit: z.number().int().min(1).max(MAX_GROUPS_PER_PAGE).default(50) }),
    run: async ({ offset, limit }, { call }) =>
      mapResult<{ groups: unknown[] }>(await call({ handler: listUncategorized, method: "GET", path: "/api/transactions/categorize-suggestions" }), ({ groups }) => ({
        total: groups.length,
        groups: groups.slice(offset, offset + limit),
      })),
  }),
  writeTool({
    name: "categorize_transactions",
    title: "Categorize transactions",
    description: "Gives a category to groups of transactions, all or nothing. An income category needs money in, a spending category money out.",
    input: categorizeInput,
    run: ({ groups }, { call }) =>
      call({
        handler: applyCategories,
        method: "POST",
        path: "/api/transactions/categorize-apply",
        // The route wants a key also when no rule is made; an id matches no merchant, so no suggestion is marked as decided.
        body: { groups: groups.map((group) => ({ ...group, merchantKey: group.merchantKey ?? group.transactionIds[0] })) },
      }),
  }),
  writeTool({
    name: "apply_safe_categories",
    title: "Apply rules and safe suggestions",
    description: "Applies the user's rules and, if the user turned it on, the suggestions the app is almost certain of to the transactions without a category.",
    input: z.object({}),
    run: (_args, { call }) => call({ handler: applySafeCategories, method: "POST", path: "/api/transactions/categorize-auto" }),
  }),
  readTool({
    name: "preview_recategorization",
    title: "Preview a recategorization",
    description: "Which automatically categorized transactions would change category with today's rules. Changes nothing. Also returns the last run that can be undone.",
    input: z.object({ ruleId: id.optional().describe("Only the past transactions of this rule"), includeLegacy: z.boolean().default(false).describe("Also older transactions with no known origin") }),
    run: ({ ruleId, includeLegacy }, { call }) =>
      call({ handler: previewRecategorize, method: "GET", path: "/api/transactions/recategorize", query: ruleId ? { scope: "regola", ruleId } : { scope: "tutto", legacy: includeLegacy ? 1 : undefined } }),
  }),
  writeTool({
    name: "recategorize_transactions",
    title: "Recategorize past transactions",
    description: "Applies preview_recategorization to the chosen groupKeys (all of them if left out). scope: tutto = everything, regola = one rule (needs ruleId). Can be undone for 7 days.",
    input: z.object(recategorizeApplySchema.shape),
    run: (body, { call }) => call({ handler: recategorize, method: "POST", path: "/api/transactions/recategorize", body }),
  }),
  writeTool({
    name: "undo_recategorization",
    title: "Undo a recategorization",
    description: "Puts back the categories a recategorization changed, by runId.",
    input: recategorizeUndoSchema,
    run: (body, { call }) => call({ handler: undoRecategorize, method: "POST", path: "/api/transactions/recategorize/undo", body }),
  }),
];
