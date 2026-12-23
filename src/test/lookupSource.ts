import type { StockId } from '@/domain';
import { InventoryError, LocalInventorySource, type VehicleBatch } from '@/services';

/** Local stock whose lookup of several vehicles can fail, in part or as a whole. Change the fields to recover. */
export class LookupSource extends LocalInventorySource {
  /** The whole request fails. */
  isDown = false;
  /** Never answers, so the loading state stays. */
  isStuck = false;
  failed: readonly string[] = [];
  missing: readonly string[] = [];
  readonly asked: (readonly StockId[])[] = [];

  override async getByStockIds(stockIds: readonly StockId[], signal?: AbortSignal): Promise<VehicleBatch> {
    this.asked.push(stockIds);
    if (this.isStuck) return new Promise(() => undefined);
    const batch = await super.getByStockIds(stockIds, signal);
    if (this.isDown) throw new InventoryError('unavailable', 'Unavailable in this test.');
    const isGone = (id: StockId) => this.missing.includes(id) || this.failed.includes(id);
    return {
      vehicles: batch.vehicles.filter((vehicle) => !isGone(vehicle.stockId)),
      missing: [...batch.missing, ...stockIds.filter((id) => this.missing.includes(id))],
      failed: stockIds.filter((id) => this.failed.includes(id)),
    };
  }
}
