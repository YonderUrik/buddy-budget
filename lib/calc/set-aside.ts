import { SET_ASIDE_GROUP_KEY, categoryGroupKey } from "@/lib/categories/groups";
import type { Category } from "@/lib/db/schema/categories";
import type { Transaction } from "@/lib/db/schema/transactions";
import { computeSummary, isExpense, type DateRange } from "./expenses";

/**
 * Money set aside is not spending: an outflow in a «Te futuro» category (savings, investments, emergency fund) still
 * belongs to the user. Every «spent» figure drops it with `withoutSetAside` and may show it apart (`computeSetAside`).
 */

type GroupedCategory = Pick<Category, "id" | "type" | "isFallback">;

/** Ids of the categories whose outflows are money set aside. */
export function setAsideCategoryIds(categories: readonly GroupedCategory[]): Set<string> {
  return new Set(categories.filter((c) => categoryGroupKey(c) === SET_ASIDE_GROUP_KEY).map((c) => c.id));
}

/** The transactions without the money set aside: what remains are real expenses, income and transfers. */
export function withoutSetAside(transactions: Transaction[], categories: readonly GroupedCategory[]): Transaction[] {
  const ids = setAsideCategoryIds(categories);
  return ids.size === 0 ? transactions : transactions.filter((t) => !(isExpense(t) && ids.has(t.categoryId)));
}

/** Money set aside in the range (positive), net of the shares excluded with «Dividi». */
export function computeSetAside(transactions: Transaction[], categories: readonly GroupedCategory[], range: DateRange): number {
  const ids = setAsideCategoryIds(categories);
  return computeSummary(transactions.filter((t) => ids.has(t.categoryId)), range).speseEffettive;
}
