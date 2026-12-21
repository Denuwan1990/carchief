import type { StockId } from './stockId';

/** Saves or unsaves a vehicle by stock ID. Returns a new set; the previous one is unchanged. */
export function toggleSaved(saved: ReadonlySet<StockId>, stockId: StockId): ReadonlySet<StockId> {
  const next = new Set(saved);
  if (next.has(stockId)) next.delete(stockId);
  else next.add(stockId);
  return next;
}
