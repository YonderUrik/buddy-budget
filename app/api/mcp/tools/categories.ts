import { z } from "zod";
import { DELETE as removeBudget, PUT as setBudget } from "@/app/api/budgets/[categoryId]/route";
import { GET as listCategories, POST as createCategory } from "@/app/api/categories/route";
import { DELETE as deleteCategory, PATCH as updateCategory } from "@/app/api/categories/[id]/route";
import { GET as listRules, POST as createRule } from "@/app/api/categorization-rules/route";
import { DELETE as deleteRule, PATCH as updateRule } from "@/app/api/categorization-rules/[id]/route";
import { upsertBudgetSchema } from "@/lib/validation/budgets";
import { createCategorySchema, updateCategorySchema } from "@/lib/validation/categories";
import { createRuleSchema, updateRuleSchema } from "@/lib/validation/categorization-rules";
import { deleteTool, readTool, writeTool, type AppTool } from "./define";

const id = z.uuid();
const TYPES = "type: dovuta = needs, voluta = wants, futuro = savings and investments, saltuaria = occasional, entrata = income, trasferimento = transfers between own accounts (left out of spending)";

/** Categories, the rules that assign them and their budgets. */
export const categoryTools: AppTool[] = [
  readTool({
    name: "list_categories",
    title: "Categories",
    description: `The user's categories with their ids. ${TYPES}. isFallback marks «to categorize».`,
    input: z.object({}),
    run: (_args, { call }) => call({ handler: listCategories, method: "GET", path: "/api/categories" }),
  }),
  writeTool({
    name: "create_category",
    title: "Add a category",
    description: `Adds a category. ${TYPES}.`,
    input: createCategorySchema,
    run: (body, { call }) => call({ handler: createCategory, method: "POST", path: "/api/categories", body }),
  }),
  writeTool({
    name: "update_category",
    title: "Change a category",
    description: `Changes name, type, color, icon or description. Turning it into a transfer leaves its transactions out of spending and deletes its budget. ${TYPES}.`,
    input: z.object({ id, ...updateCategorySchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateCategory, method: "PATCH", path: `/api/categories/${id}`, params: { id }, body }),
  }),
  deleteTool({
    name: "delete_category",
    title: "Delete a category",
    description: "Deletes a category with its budget and rules; its transactions go back to «to categorize».",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteCategory, method: "DELETE", path: `/api/categories/${args.id}`, params: args }),
  }),
  readTool({
    name: "list_categorization_rules",
    title: "Categorization rules",
    description: "The rules that categorize new transactions by themselves. matchType: merchant = same merchant, contains = the text contains the pattern.",
    input: z.object({}),
    run: (_args, { call }) => call({ handler: listRules, method: "GET", path: "/api/categorization-rules" }),
  }),
  writeTool({
    name: "create_categorization_rule",
    title: "Add a categorization rule",
    description: "Adds a rule and applies it at once to the transactions without a category (applied). pastMatches counts the ones already categorized by the app that it would change: see recategorize_transactions. splitPercentage is the share left out of spending (0-1).",
    input: createRuleSchema,
    run: (body, { call }) => call({ handler: createRule, method: "POST", path: "/api/categorization-rules", body }),
  }),
  writeTool({
    name: "update_categorization_rule",
    title: "Change a categorization rule",
    description: "Changes a rule and applies it at once to the transactions without a category.",
    input: z.object({ id, ...updateRuleSchema.shape }),
    run: ({ id, ...body }, { call }) => call({ handler: updateRule, method: "PATCH", path: `/api/categorization-rules/${id}`, params: { id }, body }),
  }),
  deleteTool({
    name: "delete_categorization_rule",
    title: "Delete a categorization rule",
    description: "Deletes a rule; transactions already categorized keep their category.",
    input: z.object({ id }),
    run: (args, { call }) => call({ handler: deleteRule, method: "DELETE", path: `/api/categorization-rules/${args.id}`, params: args }),
  }),
  writeTool({
    name: "set_budget",
    title: "Set a budget",
    description: "Sets the monthly budget of a category: monthlyAmount for every month, rollover to carry the leftover over, singleMonth for one month only (amount null goes back to the usual one).",
    input: z.object({ categoryId: id, ...upsertBudgetSchema.shape }),
    run: ({ categoryId, ...body }, { call }) => call({ handler: setBudget, method: "PUT", path: `/api/budgets/${categoryId}`, params: { categoryId }, body }),
  }),
  deleteTool({
    name: "remove_budget",
    title: "Remove a budget",
    description: "Removes the budget of a category.",
    input: z.object({ categoryId: id }),
    run: (args, { call }) => call({ handler: removeBudget, method: "DELETE", path: `/api/budgets/${args.categoryId}`, params: args }),
  }),
];
