import type { BodyType, NumericRange, StockId, VehicleSummary } from '@/domain';

export type CollectionName = 'latestArrivals' | 'premium' | 'recommended';

export type InventorySort =
  'recommended' | 'priceLowToHigh' | 'priceHighToLow' | 'newestYear' | 'lowestMileage';

/** An applied search. Every field is optional; an empty query lists all stock. */
export interface InventoryQuery {
  /** A stock ID (exact match) or make and model words. */
  readonly keyword?: string | undefined;
  readonly make?: string | undefined;
  /** Exact model name, for example "Sienta". Same-name units are all returned. */
  readonly model?: string | undefined;
  readonly bodyType?: BodyType | undefined;
  readonly year?: NumericRange | undefined;
  /** Price range in the base currency. Vehicles without a public price are excluded when it is set. */
  readonly priceUsd?: NumericRange | undefined;
  readonly sort?: InventorySort | undefined;
}

export interface SearchResult {
  readonly items: readonly VehicleSummary[];
  readonly total: number;
  /** Set when the keyword was a stock ID that exists, so the interface can confirm the exact match. */
  readonly matchedStockId: StockId | null;
}

export type InventoryErrorCode = 'unavailable' | 'invalidQuery';

/** A failure the interface can explain: the service is unavailable (retry), or the query is invalid. */
export class InventoryError extends Error {
  override readonly name = 'InventoryError';
  readonly code: InventoryErrorCode;

  constructor(code: InventoryErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

/**
 * The single seam between the interface and vehicle data. The local adapter
 * reads typed fixtures; a production adapter would call a REST or GraphQL API
 * with the same contract. Every method accepts an AbortSignal and rejects
 * with an AbortError when cancelled, so callers can drop stale requests.
 */
export interface InventorySource {
  search(query: InventoryQuery, signal?: AbortSignal): Promise<SearchResult>;
  getByStockId(stockId: StockId, signal?: AbortSignal): Promise<VehicleSummary | null>;
  listCollection(name: CollectionName, signal?: AbortSignal): Promise<readonly VehicleSummary[]>;
}
