import type { VehicleSummary } from '@/domain';
import type { CollectionName } from '@/services';

import { useInventory } from './InventoryProvider';
import { useGuardedRequest, type RequestStatus } from './useGuardedRequest';

export interface CollectionState {
  readonly status: Exclude<RequestStatus, 'idle'> | 'empty';
  readonly vehicles: readonly VehicleSummary[];
  /** True while Try again runs, so the error and the focus can stay in place. */
  readonly isRetrying: boolean;
  readonly retry: () => void;
}

/** Loads a curated homepage collection with loading, empty, error and retry states. */
export function useCollection(name: CollectionName): CollectionState {
  const { source } = useInventory();
  const request = useGuardedRequest(name, (signal) => source.listCollection(name, signal));
  const vehicles = request.data ?? [];
  const status =
    request.status === 'ready' && vehicles.length === 0
      ? 'empty'
      : request.status === 'idle'
        ? 'loading'
        : request.status;
  return { status, vehicles, isRetrying: request.isRetrying, retry: request.retry };
}
