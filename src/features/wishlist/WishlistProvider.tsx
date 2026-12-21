import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import { toggleSaved, type StockId, type StockIdStore } from '@/domain';

export type WishlistOutcome = 'saved' | 'removed';

export interface WishlistState {
  readonly savedIds: ReadonlySet<StockId>;
  readonly isSaved: (stockId: StockId) => boolean;
  /** Saves or removes a vehicle by stock ID and returns what happened (for the status message). */
  readonly toggle: (stockId: StockId) => WishlistOutcome;
}

const WishlistContext = createContext<WishlistState | null>(null);

export interface WishlistProviderProps {
  /** Saved stock IDs to start with (stories and tests). Wins over `store`. */
  readonly initialSaved?: readonly StockId[] | undefined;
  /** Where the list is kept between page loads (the app passes session storage). Without it nothing is kept. */
  readonly store?: StockIdStore | undefined;
  readonly children: ReactNode;
}

/** Owner of the saved vehicles. Keyed by stock ID only, so list order and display names never matter. */
export function WishlistProvider({ initialSaved, store, children }: WishlistProviderProps) {
  const [savedIds, setSavedIds] = useState<ReadonlySet<StockId>>(
    () => new Set(initialSaved ?? store?.load() ?? []),
  );
  const latest = useRef(savedIds);

  const toggle = useCallback(
    (stockId: StockId): WishlistOutcome => {
      const next = toggleSaved(latest.current, stockId);
      latest.current = next;
      setSavedIds(next);
      store?.save([...next]);
      return next.has(stockId) ? 'saved' : 'removed';
    },
    [store],
  );

  const value = useMemo<WishlistState>(
    () => ({ savedIds, isSaved: (stockId) => savedIds.has(stockId), toggle }),
    [savedIds, toggle],
  );
  return <WishlistContext value={value}>{children}</WishlistContext>;
}

export function useWishlist(): WishlistState {
  const state = use(WishlistContext);
  if (state === null) throw new Error('useWishlist must be used inside WishlistProvider');
  return state;
}
