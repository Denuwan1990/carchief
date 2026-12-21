import type { StockId } from './stockId';

/** Maximum number of vehicles in a comparison. */
export const COMPARE_LIMIT = 3;

export type CompareOutcome = 'added' | 'removed' | 'limitReached';
export type CompareStatus = 'selected' | 'available' | 'limitReached';

export interface CompareToggleResult {
  readonly outcome: CompareOutcome;
  readonly selection: readonly StockId[];
}

/** Adds or removes a vehicle, keeping selection order; refuses a vehicle beyond the limit. */
export function toggleCompare(
  selection: readonly StockId[],
  stockId: StockId,
  limit: number = COMPARE_LIMIT,
): CompareToggleResult {
  if (selection.includes(stockId)) {
    return { outcome: 'removed', selection: selection.filter((id) => id !== stockId) };
  }
  if (selection.length >= limit) return { outcome: 'limitReached', selection };
  return { outcome: 'added', selection: [...selection, stockId] };
}

export function compareStatusOf(
  selection: readonly StockId[],
  stockId: StockId,
  limit: number = COMPARE_LIMIT,
): CompareStatus {
  if (selection.includes(stockId)) return 'selected';
  return selection.length >= limit ? 'limitReached' : 'available';
}
