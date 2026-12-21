import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  compareStatusOf,
  toggleCompare,
  type CompareOutcome,
  type CompareStatus,
  type StockId,
} from '@/domain';

export interface CompareState {
  /** Compared stock IDs in the order they were added (at most three). */
  readonly selection: readonly StockId[];
  readonly statusOf: (stockId: StockId) => CompareStatus;
  /** Adds or removes a vehicle; returns `limitReached` instead of adding a fourth. */
  readonly toggle: (stockId: StockId) => CompareOutcome;
  readonly clear: () => void;
}

const CompareContext = createContext<CompareState | null>(null);

export interface CompareProviderProps {
  readonly initialSelection?: readonly StockId[] | undefined;
  readonly children: ReactNode;
}

/** Owner of the comparison selection. The limit rule is the pure domain function. */
export function CompareProvider({ initialSelection = [], children }: CompareProviderProps) {
  const [selection, setSelection] = useState<readonly StockId[]>(initialSelection);
  const latest = useRef(selection);

  const toggle = useCallback((stockId: StockId): CompareOutcome => {
    const result = toggleCompare(latest.current, stockId);
    latest.current = result.selection;
    setSelection(result.selection);
    return result.outcome;
  }, []);

  const clear = useCallback(() => {
    latest.current = [];
    setSelection([]);
  }, []);

  const value = useMemo<CompareState>(
    () => ({ selection, statusOf: (stockId) => compareStatusOf(selection, stockId), toggle, clear }),
    [selection, toggle, clear],
  );
  return <CompareContext value={value}>{children}</CompareContext>;
}

export function useCompare(): CompareState {
  const state = use(CompareContext);
  if (state === null) throw new Error('useCompare must be used inside CompareProvider');
  return state;
}
