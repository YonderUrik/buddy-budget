import { z } from "zod";
import { GET as listDebts, POST as createDebt } from "@/app/api/debts/route";
import { DELETE as deleteDebt, PATCH as updateDebt } from "@/app/api/debts/[id]/route";
import { POST as addDebtEvent } from "@/app/api/debts/[id]/events/route";
import { DELETE as deleteDebtEvent } from "@/app/api/debts/[id]/events/[eventId]/route";
import { POST as payDueInstallments } from "@/app/api/debts/[id]/payments/bulk/route";
import { GET as listGoals, POST as createGoal } from "@/app/api/goals/route";
import { DELETE as deleteGoal, PATCH as updateGoal } from "@/app/api/goals/[id]/route";
import { POST as reorderGoals } from "@/app/api/goals/reorder/route";
import { GET as listPension } from "@/app/api/pension/route";
import { POST as createFund } from "@/app/api/pension/funds/route";
import { DELETE as deleteFund, PATCH as updateFund } from "@/app/api/pension/funds/[id]/route";
import { POST as saveSnapshot } from "@/app/api/pension/funds/[id]/snapshots/route";
import { DELETE as deleteSnapshot } from "@/app/api/pension/funds/[id]/snapshots/[snapshotId]/route";
import { GET as listSubscriptions, POST as saveSubscription } from "@/app/api/subscriptions/route";
import { DELETE as deleteSubscription, PATCH as updateSubscription } from "@/app/api/subscriptions/[id]/route";
import type { DebtsViewData } from "@/lib/debts/view";
import { createDebtEventSchema, createDebtSchema, DEBT_MAX_INSTALLMENTS, updateDebtSchema } from "@/lib/validation/debts";
import { createGoalSchema, reorderGoalsSchema, updateGoalSchema } from "@/lib/validation/goals";
import { createPensionFundSchema, createPensionSnapshotSchema, updatePensionFundSchema } from "@/lib/validation/pension";
import { createManualSubscriptionSchema, decideSubscriptionSchema, updateSubscriptionSchema } from "@/lib/validation/subscriptions";
import { deleteTool, mapResult, readTool, writeTool, type AppTool } from "./define";

const id = z.uuid();
/** Unpaid instalments listed for each loan: enough to record payments without the whole plan. */
const LISTED_INSTALLMENTS = 12;

const subscriptionTools: AppTool[] = [
  readTool({
    name: "list_subscriptions",
    title: "Subscriptions",
    description: "Recurring charges found in the transactions or added by hand, with amount, frequency and next charge. status: confermato = confirmed, escluso = not a subscription, terminato = ended.",
    input: z.object({}),
    run: (_args, { call }) => call({ handler: listSubscriptions, method: "GET", path: "/api/subscriptions" }),
  }),
  writeTool({
    name: "decide_subscription",
    title: "Confirm or exclude a detected subscription",
    description: "Saves the user's choice on a detected subscription: copy key, name, amount and cadence exactly from list_subscriptions.",
    input: decideSubscriptionSchema.omit({ origin: true }),
    run: (body, { call }) => call({ handler: saveSubscription, method: "POST", path: "/api/subscriptions", body: { ...body, origin: "rilevato" } }),
  }),
  writeTool({
    name: "create_subscription",
    title: "Add a subscription",
    description: "Adds a subscription by hand; nextDate is its next charge.",
    input: createManualSubscriptionSchema.omit({ origin: true }),
    run: (body, { call }) => call({ handler: saveSubscription, method: "POST", path: "/api/subscriptions", body: { ...body, origin: "manuale" } }),
  }),
  writeTool({
    name: "update_subscription",
    title: "Change a subscription",
    description: "Changes a saved subscription.",
    input: z.object({ id, ...updateSubscriptionSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateSubscription, method: "PATCH", path: `/api/subscriptions/${id}`, params: { id }, body }),
  }),
  deleteTool({
    name: "delete_subscription",
    title: "Delete a subscription",
    description: "Deletes a saved subscription or the choice made on a detected one, which may then show up again.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteSubscription, method: "DELETE", path: `/api/subscriptions/${args.id}`, params: args }),
  }),
];

const goalTools: AppTool[] = [
  readTool({
    name: "list_goals",
    title: "Savings goals",
    description: "Savings goals in priority order, with progress and expected date, and the accounts and securities still free to fund them.",
    input: z.object({}),
    run: (_args, { call }) => call({ handler: listGoals, method: "GET", path: "/api/goals" }),
  }),
  writeTool({
    name: "create_goal",
    title: "Add a goal",
    description: "Adds a savings goal. sources assign part of an account or of a security (exactly one of the two ids each); no money moves.",
    input: createGoalSchema,
    run: (body, { call }) => call({ handler: createGoal, method: "POST", path: "/api/goals", body }),
  }),
  writeTool({
    name: "update_goal",
    title: "Change a goal",
    description: "Changes a goal. sources, if given, replaces all the assigned parts; achieved marks it as reached or opens it again.",
    input: z.object({ id, ...updateGoalSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateGoal, method: "PATCH", path: `/api/goals/${id}`, params: { id }, body }),
  }),
  writeTool({
    name: "reorder_goals",
    title: "Reorder goals",
    description: "Sets the priority order: all the goal ids, first to last.",
    input: reorderGoalsSchema,
    run: (body, { call }) => call({ handler: reorderGoals, method: "POST", path: "/api/goals/reorder", body }),
  }),
  deleteTool({
    name: "delete_goal",
    title: "Delete a goal",
    description: "Deletes a goal; the money assigned to it stays where it is.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteGoal, method: "DELETE", path: `/api/goals/${args.id}`, params: args }),
  }),
];

const debtTools: AppTool[] = [
  readTool({
    name: "list_debts",
    title: "Loans",
    description: `Loans with what is left to pay, the next ${LISTED_INSTALLMENTS} unpaid instalments and the recorded events.`,
    input: z.object({}),
    run: async (_args, { call }) =>
      mapResult<DebtsViewData>(await call({ handler: listDebts, method: "GET", path: "/api/debts" }), ({ debts, overview }) => ({
        overview,
        debts: debts.map(({ plan, ...debt }) => ({ ...debt, totals: plan.totals, warnings: plan.warnings, unpaidInstallments: plan.rows.filter((row) => row.status !== "pagata").slice(0, LISTED_INSTALLMENTS) })),
      })),
  }),
  writeTool({
    name: "create_debt",
    title: "Add a loan",
    description: "Adds a loan. startMode: nuovo = new, origine = rebuilt from the contract, fotografia = as it stands today (principal = what is left, installments = the remaining ones, anchorDate = today). annualRate is in percent.",
    input: z.object(createDebtSchema.shape),
    run: (body, { call }) => call({ handler: createDebt, method: "POST", path: "/api/debts", body }),
  }),
  writeTool({
    name: "update_debt",
    title: "Change a loan",
    description: "Changes the name or the extra costs of a loan. Its conditions change with add_debt_event.",
    input: z.object({ id, ...updateDebtSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateDebt, method: "PATCH", path: `/api/debts/${id}`, params: { id }, body }),
  }),
  deleteTool({
    name: "delete_debt",
    title: "Delete a loan",
    description: "Deletes a loan with all its recorded events.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteDebt, method: "DELETE", path: `/api/debts/${args.id}`, params: args }),
  }),
  writeTool({
    name: "add_debt_event",
    title: "Record an event of a loan",
    description: "Records a paid instalment, a rate change, a balance correction or an early repayment. It only records it: no money moves.",
    input: z.object({ debtId: id, event: createDebtEventSchema }),
    run: ({ debtId, event }, { call }) => call({ handler: addDebtEvent, method: "POST", path: `/api/debts/${debtId}/events`, params: { id: debtId }, body: event }),
  }),
  writeTool({
    name: "mark_installments_paid",
    title: "Mark due instalments as paid",
    description: "Marks every instalment already due and unpaid as paid, up to the given number, with the date and amount of the plan.",
    input: z.object({ debtId: id, upToInstallment: z.number().int().min(1).max(DEBT_MAX_INSTALLMENTS) }),
    run: ({ debtId, ...body }, { call }) => call({ handler: payDueInstallments, method: "POST", path: `/api/debts/${debtId}/payments/bulk`, params: { id: debtId }, body }),
  }),
  deleteTool({
    name: "delete_debt_event",
    title: "Delete an event of a loan",
    description: "Deletes a recorded event; the plan is calculated again without it.",
    input: z.object({ debtId: id, eventId: id }),
    run: ({ debtId, eventId }, { call }) => call({ handler: deleteDebtEvent, method: "DELETE", path: `/api/debts/${debtId}/events/${eventId}`, params: { id: debtId, eventId } }),
  }),
];

const pensionTools: AppTool[] = [
  readTool({
    name: "list_pension_funds",
    title: "Pension funds",
    description: "Pension funds (Italy only) with their snapshots: net contributions and value at a date.",
    input: z.object({}),
    run: (_args, { call }) => call({ handler: listPension, method: "GET", path: "/api/pension" }),
  }),
  writeTool({
    name: "create_pension_fund",
    title: "Add a pension fund",
    description: "Adds a pension fund with the date the user joined it.",
    input: createPensionFundSchema,
    run: (body, { call }) => call({ handler: createFund, method: "POST", path: "/api/pension/funds", body }),
  }),
  writeTool({
    name: "update_pension_fund",
    title: "Change a pension fund",
    description: "Changes the name or the joining date of a pension fund.",
    input: z.object({ id, ...updatePensionFundSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateFund, method: "PATCH", path: `/api/pension/funds/${id}`, params: { id }, body }),
  }),
  deleteTool({
    name: "delete_pension_fund",
    title: "Delete a pension fund",
    description: "Deletes a pension fund with its snapshots.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteFund, method: "DELETE", path: `/api/pension/funds/${args.id}`, params: args }),
  }),
  writeTool({
    name: "save_pension_snapshot",
    title: "Record a pension snapshot",
    description: "Records net contributions and value of a fund at a date; the same date is replaced.",
    input: z.object({ fundId: id, ...createPensionSnapshotSchema.shape }),
    run: ({ fundId, ...body }, { call }) => call({ handler: saveSnapshot, method: "POST", path: `/api/pension/funds/${fundId}/snapshots`, params: { id: fundId }, body }),
  }),
  deleteTool({
    name: "delete_pension_snapshot",
    title: "Delete a pension snapshot",
    description: "Deletes one snapshot of a fund.",
    input: z.object({ fundId: id, snapshotId: id }),
    run: ({ fundId, snapshotId }, { call }) => call({ handler: deleteSnapshot, method: "DELETE", path: `/api/pension/funds/${fundId}/snapshots/${snapshotId}`, params: { id: fundId, snapshotId } }),
  }),
];

/** Subscriptions, goals, loans and pension funds. */
export const planningTools: AppTool[] = [...subscriptionTools, ...goalTools, ...debtTools, ...pensionTools];
