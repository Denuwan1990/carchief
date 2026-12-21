import { createContext, use, useMemo, type ReactNode } from 'react';

import type { SearchCatalogue } from '@/domain';
import type { InventorySource } from '@/services';

export interface InventoryContextValue {
  readonly source: InventorySource;
  /** Makes, models and body types that exist, for search options and URL validation. */
  readonly catalogue: SearchCatalogue;
}

const InventoryContext = createContext<InventoryContextValue | null>(null);

export interface InventoryProviderProps extends InventoryContextValue {
  readonly children: ReactNode;
}

/**
 * Gives features the inventory source and its search catalogue. The app
 * composition chooses the adapter (the local fixtures today, an HTTP source
 * later), so sections never import services or data directly.
 */
export function InventoryProvider({ source, catalogue, children }: InventoryProviderProps) {
  const value = useMemo(() => ({ source, catalogue }), [source, catalogue]);
  return <InventoryContext value={value}>{children}</InventoryContext>;
}

export function useInventory(): InventoryContextValue {
  const value = use(InventoryContext);
  if (value === null) throw new Error('useInventory must be used inside InventoryProvider');
  return value;
}
