import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  compareStatusOf,
  mergeCompare,
  toggleCompare,
  type CompareOutcome,
  type CompareStatus,
  type StockId,
  type StockIdStore,
} from '@/domain';

export interface CompareState {
  /** Compared stock IDs in the order they were added (at most three). */
  readonly selection: readonly StockId[];
  readonly statusOf: (stockId: StockId) => CompareStatus;
  /** Adds or removes a vehicle; returns `limitReached` instead of adding a fourth. */
  readonly toggle: (stockId: StockId) => CompareOutcome;
  readonly clear: () => void;
  /**
   * Brings back an earlier selection (undo after clearing). Vehicles selected
   * since then stay; the rest return in order within the limit. Returns how many came back.
   */
  readonly restore: (previous: readonly StockId[]) => number;
}

const CompareContext = createContext<CompareState | null>(null);

export interface CompareProviderProps {
  /** Selection to start with (stories and tests). Wins over `store`. */
  readonly initialSelection?: readonly StockId[] | undefined;
  /** Where the selection is kept between page loads (the app passes session storage). Without it nothing is kept. */
  readonly store?: StockIdStore | undefined;
  readonly children: ReactNode;
}

/** Owner of the comparison selection. The limit rule is the pure domain function. */
export function CompareProvider({ initialSelection, store, children }: CompareProviderProps) {
  const [selection, setSelection] = useState<readonly StockId[]>(
    () => initialSelection ?? store?.load() ?? [],
  );
  const latest = useRef(selection);

  const commit = useCallback(
    (next: readonly StockId[]) => {
      latest.current = next;
      setSelection(next);
      store?.save(next);
    },
    [store],
  );

  const toggle = useCallback(
    (stockId: StockId): CompareOutcome => {
      const result = toggleCompare(latest.current, stockId);
      if (result.outcome !== 'limitReached') commit(result.selection);
      return result.outcome;
    },
    [commit],
  );

  const clear = useCallback(() => {
    commit([]);
  }, [commit]);

  const restore = useCallback(
    (previous: readonly StockId[]) => {
      const result = mergeCompare(latest.current, previous);
      if (result.restored > 0) commit(result.selection);
      return result.restored;
    },
    [commit],
  );

  const value = useMemo<CompareState>(
    () => ({ selection, statusOf: (stockId) => compareStatusOf(selection, stockId), toggle, clear, restore }),
    [selection, toggle, clear, restore],
  );
  return <CompareContext value={value}>{children}</CompareContext>;
}

export function useCompare(): CompareState {
  const state = use(CompareContext);
  if (state === null) throw new Error('useCompare must be used inside CompareProvider');
  return state;
}
