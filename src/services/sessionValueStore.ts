import type { ValueStore } from '@/domain';

/** Version of the stored shape. A different version is ignored rather than guessed at. */
const STORED_VALUE_VERSION = 1;

export interface ValueStoreOptions<T> {
  /** Storage key, for example "carchief.currency". */
  readonly key: string;
  /** Checks the stored value against what the site supports today; null when it cannot be used. */
  readonly restore: (stored: unknown) => T | null;
}

/**
 * Keeps one preference in the given storage. Like the stock ID store, it never
 * throws: a missing, corrupted or unsupported value reads as null, and a full
 * or blocked storage only means the choice is not kept across a reload. Use it
 * for approved preferences only, never for contact details or request text.
 */
export function createValueStore<T>(
  storage: Storage | null,
  { key, restore }: ValueStoreOptions<T>,
): ValueStore<T> {
  return {
    load: () => {
      try {
        const parsed: unknown = JSON.parse(storage?.getItem(key) ?? 'null');
        if (typeof parsed !== 'object' || parsed === null) return null;
        const { version, value } = parsed as Record<string, unknown>;
        return version === STORED_VALUE_VERSION ? restore(value) : null;
      } catch {
        return null;
      }
    },
    save: (value) => {
      try {
        if (value === null) storage?.removeItem(key);
        else storage?.setItem(key, JSON.stringify({ version: STORED_VALUE_VERSION, value }));
      } catch {
        // Storage is full or blocked: the choice still works for this page view.
      }
    },
  };
}
