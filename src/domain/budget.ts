import type { RangeBounds } from './ranges';

/** The highest budget a sourcing request takes. It is far above any price, and stops a typing mistake. */
export const budgetMaxUsd = 10_000_000;

export type BudgetIssue = 'notWholeNumber' | 'outOfRange';

/** The lowest and highest budget in a currency: 1 to 10,000,000 US dollars at its rate. */
export function budgetBounds(ratePerUsd: number): RangeBounds {
  return { min: Math.ceil(ratePerUsd), max: Math.floor(budgetMaxUsd * ratePerUsd) };
}

/** What is wrong with a budget, or null. No budget (null) is fine; NaN is text that is not a number. */
export function budgetIssue(amount: number | null, ratePerUsd: number): BudgetIssue | null {
  if (amount === null) return null;
  const { min, max } = budgetBounds(ratePerUsd);
  // The range comes first, so a number too long to be exact (Infinity) is called too high.
  if (amount < min || amount > max) return 'outOfRange';
  return Number.isInteger(amount) ? null : 'notWholeNumber';
}

/**
 * A budget in another currency, as a whole number. Rounding never changes
 * whether it is in range: 149 yen is less than a dollar, so it must not become 1.
 */
export function convertBudget(amount: number, fromRate: number, toRate: number): number {
  const converted = Math.round((amount / fromRate) * toRate);
  const from = budgetBounds(fromRate);
  const to = budgetBounds(toRate);
  if (amount < from.min) return Math.min(converted, to.min - 1);
  if (amount > from.max) return Math.max(converted, to.max + 1);
  return Math.min(Math.max(converted, to.min), to.max);
}
