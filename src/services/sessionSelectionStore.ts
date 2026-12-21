import {
  restoreStockIds,
  STORED_SELECTION_VERSION,
  type StockId,
  type StockIdStore,
  type StoredSelection,
} from '@/domain';

export interface StockIdStoreOptions {
  /** Storage key, for example "carchief.compare". */
  readonly key: string;
  /** True when the stock ID belongs to the current inventory. */
  readonly isKnown: (stockId: StockId) => boolean;
  readonly limit?: number | undefined;
}

/**
 * The browser's session storage, or null when it is blocked (private modes and
 * some embedded browsers throw on access). Session storage lasts for one tab
 * and is cleared when the tab closes.
 */
export function readSessionStorage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Keeps a list of stock IDs in the given storage. Reading never throws:
 * corrupted, outdated or unknown entries come back as an empty or shorter
 * list. Writing never throws either: a full or blocked storage only means the
 * list is not kept across a reload. Only stock IDs are written.
 */
export function createStockIdStore(
  storage: Storage | null,
  { key, isKnown, limit }: StockIdStoreOptions,
): StockIdStore {
  return {
    load: () => {
      if (storage === null) return [];
      try {
        const text = storage.getItem(key);
        return text === null ? [] : restoreStockIds(JSON.parse(text), { isKnown, limit });
      } catch {
        return [];
      }
    },
    save: (stockIds) => {
      if (storage === null) return;
      try {
        if (stockIds.length === 0) {
          storage.removeItem(key);
          return;
        }
        const value: StoredSelection = { version: STORED_SELECTION_VERSION, stockIds };
        storage.setItem(key, JSON.stringify(value));
      } catch {
        // Storage is full or blocked: the selection still works for this page view.
      }
    },
  };
}
