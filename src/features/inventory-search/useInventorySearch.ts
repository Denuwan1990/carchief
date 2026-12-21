import type { SearchResult } from '@/services';

import { useGuardedRequest, useInventory, type RequestStatus } from '../inventory';
import { serializeSearch, toInventoryQuery, type AppliedSearch } from './searchCodec';

export interface InventorySearchState {
  readonly status: RequestStatus;
  /** The newest results; kept while a changed search loads. */
  readonly result: SearchResult | undefined;
  readonly retry: () => void;
}

/** Runs the applied search; keyed by its canonical form so only a real change searches again. */
export function useInventorySearch(search: AppliedSearch | null): InventorySearchState {
  const { source } = useInventory();
  const request = useGuardedRequest(search === null ? null : serializeSearch(search), (signal) =>
    // Never called without a search: the key is null then and the request stays idle.
    search === null
      ? Promise.reject(new Error('No applied search'))
      : source.search(toInventoryQuery(search), signal),
  );
  return { status: request.status, result: request.data, retry: request.retry };
}
