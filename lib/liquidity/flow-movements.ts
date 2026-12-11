import type { DateRange } from "@/lib/calc/expenses";
import { toDateKey } from "@/lib/calc/net-worth";
import { categoryGroupKey, type CategoryGroupKey } from "@/lib/categories/groups";
import type { Category } from "@/lib/db/schema/categories";
import type { Transaction } from "@/lib/db/schema/transactions";

export type FlowMovementTarget =
  | { kind: "income"; categoryId?: string }
  | { kind: "expense"; categoryId: string }
  | { kind: "group"; groupKey: CategoryGroupKey };

export interface FlowMovementFilter {
  target: FlowMovementTarget;
  range: DateRange;
}

/** Finds movements behind a flow node, using live category assignments and the chart's date range. */
export function filterFlowMovements<T extends Pick<Transaction, "date" | "amount" | "categoryId">>(
  movements: T[],
  categories: readonly Pick<Category, "id" | "isFallback" | "type">[],
  { target, range }: FlowMovementFilter,
): T[] {
  const from = toDateKey(range.from);
  const to = toDateKey(range.to);
  const categoryIds = target.kind === "group"
    ? new Set(categories.filter((category) => categoryGroupKey(category) === target.groupKey).map((category) => category.id))
    : null;

  return movements.filter((movement) => {
    if (movement.date < from || movement.date > to) return false;
    const amount = Number(movement.amount);
    if (target.kind === "income") {
      return amount > 0 && (target.categoryId === undefined || movement.categoryId === target.categoryId);
    }
    if (amount >= 0) return false;
    return target.kind === "group"
      ? categoryIds?.has(movement.categoryId) === true
      : movement.categoryId === target.categoryId;
  });
}
