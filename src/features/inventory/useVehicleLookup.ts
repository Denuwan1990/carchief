import type { StockId, VehicleSummary } from '@/domain';

import { useInventory } from './InventoryProvider';
import { useGuardedRequest } from './useGuardedRequest';

/**
 * Resolves stock IDs (a comparison or the saved list) to vehicles, in the
 * given order. IDs that no longer exist are left out.
 */
export function useVehicleLookup(stockIds: readonly StockId[]): readonly VehicleSummary[] {
  const { source } = useInventory();
  const key = stockIds.length === 0 ? null : stockIds.join(',');
  const request = useGuardedRequest(key, async (signal) => {
    const found = await Promise.all(stockIds.map((id) => source.getByStockId(id, signal)));
    return found.filter((vehicle): vehicle is VehicleSummary => vehicle !== null);
  });
  if (key === null) return [];
  // While a changed list loads, keep the vehicles still selected so the tray does not flash empty.
  return (request.data ?? []).filter((vehicle) => stockIds.includes(vehicle.stockId));
}
