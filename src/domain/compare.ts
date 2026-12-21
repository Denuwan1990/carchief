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

export interface CompareMergeResult {
  readonly selection: readonly StockId[];
  /** How many vehicles from the earlier selection came back. */
  readonly restored: number;
}

/**
 * Brings back an earlier selection (undo after "Clear all") without undoing
 * anything the buyer did since: vehicles already selected stay first, then
 * the earlier ones in their order, without duplicates and within the limit.
 */
export function mergeCompare(
  current: readonly StockId[],
  previous: readonly StockId[],
  limit: number = COMPARE_LIMIT,
): CompareMergeResult {
  const selection = [...current];
  let restored = 0;
  for (const stockId of previous) {
    if (selection.length >= limit) break;
    if (selection.includes(stockId)) continue;
    selection.push(stockId);
    restored += 1;
  }
  return { selection, restored };
}
