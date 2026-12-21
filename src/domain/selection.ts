import { isStockId, type StockId } from './stockId';

/** Version of the stored shape. A different version is ignored rather than guessed at. */
export const STORED_SELECTION_VERSION = 1;

/** What is written to storage: stock IDs only, never names, prices or contact details. */
export interface StoredSelection {
  readonly version: typeof STORED_SELECTION_VERSION;
  readonly stockIds: readonly StockId[];
}

/** Reads and writes a list of stock IDs (for example saved or compared vehicles). */
export interface StockIdStore {
  readonly load: () => readonly StockId[];
  readonly save: (stockIds: readonly StockId[]) => void;
}

export interface RestoreOptions {
  /** True when the stock ID belongs to the current inventory. */
  readonly isKnown: (stockId: StockId) => boolean;
  readonly limit?: number | undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Turns whatever was found in storage into a safe list: canonical, known,
 * unique stock IDs in their stored order, cut to the limit. Anything else
 * (another version, a corrupted value, an unknown vehicle) is dropped.
 */
export function restoreStockIds(stored: unknown, { isKnown, limit }: RestoreOptions): StockId[] {
  if (!isRecord(stored) || stored.version !== STORED_SELECTION_VERSION) return [];
  const { stockIds } = stored;
  if (!Array.isArray(stockIds)) return [];
  const restored: StockId[] = [];
  for (const value of stockIds as unknown[]) {
    if (typeof value !== 'string' || !isStockId(value) || !isKnown(value) || restored.includes(value))
      continue;
    restored.push(value);
    if (limit !== undefined && restored.length >= limit) break;
  }
  return restored;
}
