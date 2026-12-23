import { useState } from 'react';

import type { StockId, VehicleSummary } from '@/domain';
import type { VehicleBatch } from '@/services';

import { useInventory } from './InventoryProvider';
import { useGuardedRequest, type RequestStatus } from './useGuardedRequest';

export interface VehicleLookup {
  /** `error` when at least one vehicle could not be loaded, also while it is asked for again. */
  readonly status: RequestStatus;
  /** The vehicles that arrived, in the given order. */
  readonly vehicles: readonly VehicleSummary[];
  /** Not listed any more. */
  readonly missing: readonly StockId[];
  /** Could not be loaded this time. */
  readonly failed: readonly StockId[];
  /** True while the failed vehicles are asked for again: by Try again, or because the list changed. */
  readonly isRetrying: boolean;
  readonly retry: () => void;
}

/**
 * Resolves stock IDs (a comparison or the saved list) to vehicles with one
 * request. One vehicle that fails never hides the others: each ID is in the
 * vehicles, `missing` or `failed`, or still loading.
 */
export function useVehicleLookup(stockIds: readonly StockId[]): VehicleLookup {
  const { source } = useInventory();
  const key = stockIds.length === 0 ? null : stockIds.join(',');
  const request = useGuardedRequest<VehicleBatch>(key, (signal) => source.getByStockIds(stockIds, signal));

  // While a changed list loads, keep the vehicles still selected so the tray does not flash empty.
  const vehicles = (request.data?.vehicles ?? []).filter((vehicle) => stockIds.includes(vehicle.stockId));
  const missing = (request.data?.missing ?? []).filter((id) => stockIds.includes(id));
  // Counted from what is absent, so a source that forgets an ID cannot make a vehicle vanish silently.
  const absent = stockIds.filter(
    (id) => !missing.includes(id) && !vehicles.some((vehicle) => vehicle.stockId === id),
  );
  // While a list loads, only what the last answer lacked counts as failed. A vehicle just added is still loading.
  const [lastFailed, setLastFailed] = useState<readonly StockId[]>([]);
  const isLoading = request.status === 'loading';
  const failed = isLoading ? absent.filter((id) => lastFailed.includes(id)) : absent;
  if (!isLoading && failed.join() !== lastFailed.join()) setLastFailed(failed);

  return {
    status: failed.length > 0 ? 'error' : request.status,
    vehicles,
    missing,
    failed,
    isRetrying: isLoading && failed.length > 0,
    retry: request.retry,
  };
}
