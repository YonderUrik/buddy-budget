import { eq } from "drizzle-orm";
import { z } from "zod";
import { POST as createInstrument } from "@/app/api/instruments/route";
import { GET as searchInstruments } from "@/app/api/instruments/search/route";
import { PATCH as renameInstrument } from "@/app/api/instruments/[id]/route";
import { POST as createAlert } from "@/app/api/instruments/[id]/alerts/route";
import { DELETE as deleteAlert } from "@/app/api/instruments/[id]/alerts/[alertId]/route";
import { PUT as updateBreakdown } from "@/app/api/instruments/[id]/breakdown/route";
import { DELETE as deleteManualPrice, POST as setManualPrice } from "@/app/api/instruments/[id]/manual-prices/route";
import { GET as listQuotations, POST as linkQuotation } from "@/app/api/instruments/[id]/quotation/route";
import { PUT as updateInstrumentSettings } from "@/app/api/instruments/[id]/settings/route";
import { DELETE as unwatch, PUT as watch } from "@/app/api/instruments/[id]/watch/route";
import { DELETE as restoreDividends, POST as dismissDividends } from "@/app/api/investments/dividends/dismissed/route";
import { PATCH as updatePortfolio } from "@/app/api/investments/portfolio/route";
import { PUT as setTargets } from "@/app/api/investments/targets/route";
import { POST as addTaxLoss } from "@/app/api/investments/tax-carryforwards/route";
import { DELETE as deleteTaxLoss } from "@/app/api/investments/tax-carryforwards/[id]/route";
import { POST as createOperation } from "@/app/api/investments/transactions/route";
import { DELETE as deleteOperation, PATCH as updateOperation } from "@/app/api/investments/transactions/[id]/route";
import { db } from "@/lib/db/client";
import { instruments, userPriceAlerts, userWatchlistItems } from "@/lib/db/schema/investments";
import { INVESTMENT_TRANSACTION_TYPES } from "@/lib/investments/constants";
import { loadInvestmentData, loadUserTransactions } from "@/lib/investments/data";
import {
  createInstrumentSchema,
  createInvestmentTransactionSchema,
  createPriceAlertSchema,
  createTaxCarryforwardSchema,
  dismissDividendSchema,
  linkQuotationSchema,
  manualPriceSchema,
  updateBreakdownSchema,
  updateInstrumentSchema,
  updateInstrumentSettingsSchema,
  updateInvestmentTransactionSchema,
  updatePortfolioSchema,
  updateTargetsSchema,
} from "@/lib/validation/investments";
import { deleteTool, readTool, writeTool, type AppTool } from "./define";

const id = z.uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("YYYY-MM-DD");
const MAX_OPERATIONS_PER_PAGE = 200;
const OPERATION_TYPES = "type: acquisto = buy, vendita = sell, dividendo = dividend, cedola = coupon, rimborso = redemption, split, rettifica = broker adjustment";
const OPERATION_FIELDS = "Buys and sells need quantity and price, dividends and coupons grossAmount, a split its ratio as quantity. Price and grossAmount are in the security's currency, fees and taxes in the user's; fxRate is units of the user's currency for one of the security's";

const operationTools: AppTool[] = [
  readTool({
    name: "list_investment_operations",
    title: "Investment operations",
    description: `Investment operations, newest first, with their ids. ${OPERATION_TYPES}. Imported ones come from a broker: they can be deleted but not changed.`,
    input: z.object({
      from: day.optional(),
      to: day.optional(),
      instrumentId: id.optional(),
      type: z.enum(INVESTMENT_TRANSACTION_TYPES).optional(),
      offset: z.number().int().min(0).default(0),
      limit: z.number().int().min(1).max(MAX_OPERATIONS_PER_PAGE).default(100),
    }),
    run: async ({ from, to, instrumentId, type, offset, limit }, { user }) => {
      const matching = (await loadUserTransactions(user.id, instrumentId)).filter((row) => (!from || row.date >= from) && (!to || row.date <= to) && (!type || row.type === type)).reverse();
      const page = matching.slice(offset, offset + limit);
      const data = await loadInvestmentNames(page.map((row) => row.instrumentId));
      return {
        ok: true,
        data: {
          currency: user.currency,
          total: matching.length,
          operations: page.map((row) => ({
            id: row.id,
            date: row.date,
            type: row.type,
            instrumentId: row.instrumentId,
            name: data.get(row.instrumentId)?.name ?? null,
            instrumentCurrency: data.get(row.instrumentId)?.currency ?? null,
            portfolioId: row.portfolioId,
            quantity: Number(row.quantity),
            price: Number(row.price),
            grossAmount: row.grossAmount === null ? null : Number(row.grossAmount),
            fxRate: Number(row.fxRate),
            fees: Number(row.fees),
            taxes: Number(row.taxes),
            note: row.note,
            imported: row.statementAccountKey !== null,
          })),
        },
      };
    },
  }),
  writeTool({
    name: "create_investment_operation",
    title: "Record an investment operation",
    description: `Records an operation already made at the broker: nothing is bought or sold. Find instrumentId with get_investments or search_instruments. ${OPERATION_TYPES}. ${OPERATION_FIELDS} (looked up if left out).`,
    input: z.object(createInvestmentTransactionSchema.shape),
    run: (body, { call }) => call({ handler: createOperation, method: "POST", path: "/api/investments/transactions", body }),
  }),
  writeTool({
    name: "update_investment_operation",
    title: "Change an investment operation",
    description: `Replaces a hand-typed operation: send all its fields, also the unchanged ones. ${OPERATION_FIELDS} (kept if left out).`,
    input: z.object({ id, ...updateInvestmentTransactionSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateOperation, method: "PATCH", path: `/api/investments/transactions/${id}`, params: { id }, body }),
  }),
  deleteTool({
    name: "delete_investment_operation",
    title: "Delete an investment operation",
    description: "Deletes an operation from BuddyBudget; an imported one is also left out of the next imports. Nothing happens at the broker.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteOperation, method: "DELETE", path: `/api/investments/transactions/${args.id}`, params: args }),
  }),
];

/** Name and currency of the given securities. */
async function loadInvestmentNames(ids: string[]) {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map<string, { name: string; currency: string }>();
  const rows = await db.query.instruments.findMany({ columns: { id: true, name: true, currency: true }, where: (table, { inArray }) => inArray(table.id, unique) });
  return new Map(rows.map((row) => [row.id, row]));
}

const portfolioTools: AppTool[] = [
  readTool({
    name: "get_investment_settings",
    title: "Portfolio settings",
    description: "Portfolios, target allocation, watchlist, price alerts, past tax losses and the tax settings of each security.",
    input: z.object({}),
    run: async (_args, { user }) => {
      const today = new Date().toISOString().slice(0, 10);
      const [data, watchlist, alerts] = await Promise.all([
        loadInvestmentData(user.id, today),
        db.select({ instrumentId: instruments.id, name: instruments.name }).from(userWatchlistItems).innerJoin(instruments, eq(instruments.id, userWatchlistItems.instrumentId)).where(eq(userWatchlistItems.userId, user.id)),
        db
          .select({ id: userPriceAlerts.id, instrumentId: instruments.id, name: instruments.name, currency: instruments.currency, direction: userPriceAlerts.direction, targetPrice: userPriceAlerts.targetPrice, status: userPriceAlerts.status })
          .from(userPriceAlerts)
          .innerJoin(instruments, eq(instruments.id, userPriceAlerts.instrumentId))
          .where(eq(userPriceAlerts.userId, user.id)),
      ]);
      return {
        ok: true,
        data: {
          portfolios: data.portfolios.map(({ id, name, taxRegime, benchmarkInstrumentId }) => ({ id, name, taxRegime, benchmarkInstrumentId })),
          targets: data.targets.map(({ instrumentId, weight }) => ({ instrumentId, weight: Number(weight) })),
          watchlist,
          priceAlerts: alerts.map((alert) => ({ ...alert, targetPrice: Number(alert.targetPrice) })),
          pastTaxLosses: data.taxCarryforwards.map((loss) => ({ ...loss, amount: Number(loss.amount) })),
          instrumentSettings: data.instrumentSettings,
        },
      };
    },
  }),
  writeTool({
    name: "update_portfolio",
    title: "Change the portfolio settings",
    description: "Changes the comparison index (benchmarkInstrumentId, null removes it) or the Italian tax regime (amministrato = the broker pays the taxes, dichiarativo = the user declares them) used for the estimates.",
    input: z.object(updatePortfolioSchema.shape),
    run: (body, { call }) => call({ handler: updatePortfolio, method: "PATCH", path: "/api/investments/portfolio", body }),
  }),
  writeTool({
    name: "set_target_allocation",
    title: "Set the target allocation",
    description: "Replaces the whole target allocation: weights are fractions and sum to 1; an empty list removes it.",
    input: updateTargetsSchema,
    run: (body, { call }) => call({ handler: setTargets, method: "PUT", path: "/api/investments/targets", body }),
  }),
  writeTool({
    name: "add_past_tax_loss",
    title: "Add a past tax loss",
    description: "Adds a capital loss (minusvalenza) from before BuddyBudget, with the year it was made. Italy only.",
    input: createTaxCarryforwardSchema,
    run: (body, { call }) => call({ handler: addTaxLoss, method: "POST", path: "/api/investments/tax-carryforwards", body }),
  }),
  deleteTool({
    name: "delete_past_tax_loss",
    title: "Delete a past tax loss",
    description: "Deletes a past capital loss entered by hand.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteTaxLoss, method: "DELETE", path: `/api/investments/tax-carryforwards/${args.id}`, params: args }),
  }),
  writeTool({
    name: "dismiss_dividends",
    title: "Dismiss suggested dividends",
    description: "Hides suggested dividends or coupons the user does not want to record, by security and date; restore true shows them again.",
    input: z.object({ ...dismissDividendSchema.shape, restore: z.boolean().default(false) }),
    run: ({ restore, ...body }, { call }) =>
      call({ handler: restore ? restoreDividends : dismissDividends, method: restore ? "DELETE" : "POST", path: "/api/investments/dividends/dismissed", body }),
  }),
];

const instrumentTools: AppTool[] = [
  readTool({
    name: "search_instruments",
    title: "Search securities",
    description: "Finds securities by name, ticker or ISIN. known ones have an id ready to use; market and crypto ones are added with create_instrument.",
    input: z.object({ query: z.string().trim().min(2).max(100) }),
    run: ({ query }, { call }) => call({ handler: searchInstruments, method: "GET", path: "/api/instruments/search", query: { q: query } }),
  }),
  writeTool({
    name: "create_instrument",
    title: "Add a security",
    description: "Adds a security (or returns the existing one) so that operations can be recorded. source: yahoo or coingecko for a search result, isin for one priced by ISIN (Italian bonds), manuale for prices typed by hand. taxRate 0.26 or 0.125 (government bonds).",
    input: z.object({ instrument: createInstrumentSchema }),
    run: ({ instrument }, { call }) => call({ handler: createInstrument, method: "POST", path: "/api/instruments", body: instrument }),
  }),
  writeTool({
    name: "rename_instrument",
    title: "Rename a security",
    description: "Renames a security the user created.",
    input: z.object({ id, ...updateInstrumentSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: renameInstrument, method: "PATCH", path: `/api/instruments/${id}`, params: { id }, body }),
  }),
  writeTool({
    name: "update_instrument_settings",
    title: "Change the tax and coupon settings of a security",
    description: "Replaces the user's settings of a security: null means automatic. Coupon rate (0.035 = 3.5%), coupons a year and maturity go together.",
    input: z.object({ id, ...updateInstrumentSettingsSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateInstrumentSettings, method: "PUT", path: `/api/instruments/${id}/settings`, params: { id }, body }),
  }),
  writeTool({
    name: "update_instrument_breakdown",
    title: "Correct sectors and areas of a security",
    description: "Replaces the sector and area weights of a security (fractions, at most 1 in total); null goes back to automatic.",
    input: z.object({ id, ...updateBreakdownSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateBreakdown, method: "PUT", path: `/api/instruments/${id}/breakdown`, params: { id }, body }),
  }),
  writeTool({
    name: "set_instrument_price",
    title: "Set the price of a security",
    description: "Sets the user's own price of a security at a date, in its currency; the same date is replaced.",
    input: z.object({ id, ...manualPriceSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: setManualPrice, method: "POST", path: `/api/instruments/${id}/manual-prices`, params: { id }, body }),
  }),
  deleteTool({
    name: "delete_instrument_price",
    title: "Delete a typed price",
    description: "Deletes the user's own price of a security at a date.",
    input: z.object({ id, date: day }),
    run: ({ id, date }, { call }) => call({ handler: deleteManualPrice, method: "DELETE", path: `/api/instruments/${id}/manual-prices`, params: { id }, query: { date } }),
  }),
  readTool({
    name: "list_instrument_quotations",
    title: "Quotations for a manual security",
    description: "Market quotations a hand-priced security could be linked to.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: listQuotations, method: "GET", path: `/api/instruments/${args.id}/quotation`, params: args }),
  }),
  writeTool({
    name: "link_instrument_quotation",
    title: "Link a security to a quotation",
    description: "Links a hand-priced security to a market quotation, so its price updates by itself.",
    input: z.object({ id, ...linkQuotationSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: linkQuotation, method: "POST", path: `/api/instruments/${id}/quotation`, params: { id }, body }),
  }),
  writeTool({
    name: "set_instrument_watched",
    title: "Follow or unfollow a security",
    description: "Adds a security to the watchlist or takes it off.",
    input: z.object({ id, watched: z.boolean() }),
    run: ({ id, watched }, { call }) => call({ handler: watched ? watch : unwatch, method: watched ? "PUT" : "DELETE", path: `/api/instruments/${id}/watch`, params: { id } }),
  }),
  writeTool({
    name: "create_price_alert",
    title: "Add a price alert",
    description: "Emails the user once when the closing price goes above (sopra) or below (sotto) targetPrice, in the security's currency.",
    input: z.object({ instrumentId: id, ...createPriceAlertSchema.shape }),
    run: ({ instrumentId, ...body }, { call }) => call({ handler: createAlert, method: "POST", path: `/api/instruments/${instrumentId}/alerts`, params: { id: instrumentId }, body }),
  }),
  deleteTool({
    name: "delete_price_alert",
    title: "Delete a price alert",
    description: "Deletes a price alert.",
    input: z.object({ instrumentId: id, alertId: id }),
    run: ({ instrumentId, alertId }, { call }) => call({ handler: deleteAlert, method: "DELETE", path: `/api/instruments/${instrumentId}/alerts/${alertId}`, params: { id: instrumentId, alertId } }),
  }),
];

/** Operations, portfolio settings and securities. */
export const investmentTools: AppTool[] = [...operationTools, ...portfolioTools, ...instrumentTools];
