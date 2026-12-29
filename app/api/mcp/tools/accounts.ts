import { z } from "zod";
import { POST as createAccount } from "@/app/api/accounts/route";
import { DELETE as deleteAccount, PATCH as updateAccount } from "@/app/api/accounts/[id]/route";
import { GET as previewDeletion } from "@/app/api/accounts/[id]/deletion/route";
import { POST as syncBank } from "@/app/api/gocardless/accounts/[accountId]/sync/route";
import { POST as syncInteractiveBrokers } from "@/app/api/ibkr-flex/accounts/[accountId]/sync/route";
import { GET as listSyncJobs } from "@/app/api/sync-jobs/route";
import { POST as syncTradeRepublic } from "@/app/api/trade-republic/accounts/[accountId]/sync/route";
import { createAccountSchema, updateAccountSchema } from "@/lib/validation/accounts";
import { deleteTool, readTool, writeTool, type AppTool, type ToolResult } from "./define";

const id = z.uuid();
/** An account belongs to one provider at most; the others answer 404 without doing anything. */
const SYNC_ROUTES = [
  { handler: syncTradeRepublic, provider: "trade-republic" },
  { handler: syncInteractiveBrokers, provider: "ibkr-flex" },
  { handler: syncBank, provider: "gocardless" },
];

/** Cash accounts and their synchronization. */
export const accountTools: AppTool[] = [
  writeTool({
    name: "create_account",
    title: "Add an account",
    description: "Adds a manual account. type is free text, usually Conto corrente, Conto risparmio, Conto deposito or Contanti.",
    input: createAccountSchema,
    run: (body, { call }) => call({ handler: createAccount, method: "POST", path: "/api/accounts", body }),
  }),
  writeTool({
    name: "update_account",
    title: "Change an account",
    description: "Changes an account. Type and balance only of a manual one: those of a linked account come from the bank.",
    input: z.object({ id, ...updateAccountSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateAccount, method: "PATCH", path: `/api/accounts/${id}`, params: { id }, body }),
  }),
  readTool({
    name: "preview_account_deletion",
    title: "What deleting an account removes",
    description: "Counts what would go with an account (transactions, investment operations, portfolios, imports) and returns the token delete_account needs. Deletes nothing.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: previewDeletion, method: "GET", path: `/api/accounts/${args.id}/deletion`, params: args }),
  }),
  deleteTool({
    name: "delete_account",
    title: "Delete an account",
    description: "Deletes an account with all its transactions and what it brought in, for good, and unlinks its bank. First call preview_account_deletion, tell the user what goes and get their confirmation; then pass its token.",
    input: z.object({ id, token: z.string().min(1).max(128) }),
    run: ({ id, token }, { call }) => call({ handler: deleteAccount, method: "DELETE", path: `/api/accounts/${id}`, params: { id }, body: { token } }),
  }),
  writeTool({
    name: "sync_account",
    title: "Sync a linked account",
    description: "Starts downloading new data of a linked bank or broker account and returns a jobId: follow it with list_sync_jobs. Banks allow a few syncs a day.",
    input: z.object({ accountId: id }),
    run: async (args, { call }) => {
      let result: ToolResult = { ok: false, status: 404, error: "This account is not linked to a bank or broker." };
      for (const { handler, provider } of SYNC_ROUTES) {
        const attempt = await call({ handler, method: "POST", path: `/api/${provider}/accounts/${args.accountId}/sync`, params: args });
        if (attempt.ok || attempt.status !== 404) {
          result = attempt;
          break;
        }
      }
      return result;
    },
  }),
  readTool({
    name: "list_sync_jobs",
    title: "Syncs in progress",
    description: "Recent and running imports and syncs with their progress.",
    input: z.object({}),
    run: (_args, { call }) => call({ handler: listSyncJobs, method: "GET", path: "/api/sync-jobs" }),
  }),
];
