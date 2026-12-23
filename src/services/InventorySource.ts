import type {
  BodyType,
  DiscountBand,
  FuelType,
  NumericRange,
  Steering,
  StockId,
  Transmission,
  VehicleColour,
  VehicleSummary,
} from '@/domain';

export type CollectionName = 'latestArrivals' | 'premium' | 'recommended';

export type InventorySort =
  'recommended' | 'priceLowToHigh' | 'priceHighToLow' | 'newestYear' | 'lowestMileage';

/** An applied search. Every field is optional; an empty query lists all stock. */
export interface InventoryQuery {
  /**
   * A stock ID, or its six digits when only one vehicle has them: an exact
   * match that ignores every filter. Otherwise words of the vehicle title, in
   * any order: each must be in the make, model or variant, or be the whole year.
   */
  readonly keyword?: string | undefined;
  readonly make?: string | undefined;
  /** Exact model name, for example "Sienta". Same-name units are all returned. */
  readonly model?: string | undefined;
  readonly bodyType?: BodyType | undefined;
  readonly year?: NumericRange | undefined;
  /** Price range in the base currency. Vehicles without a public price are excluded when it is set. */
  readonly priceUsd?: NumericRange | undefined;
  /** Within one list any value matches; different filters must all match. */
  readonly fuels?: readonly FuelType[] | undefined;
  readonly transmissions?: readonly Transmission[] | undefined;
  readonly colours?: readonly VehicleColour[] | undefined;
  readonly steerings?: readonly Steering[] | undefined;
  /** ISO country codes. */
  readonly sourceCountries?: readonly string[] | undefined;
  readonly stockLocations?: readonly string[] | undefined;
  /** Upper mileage limit in kilometres, inclusive. */
  readonly mileageMaxKm?: number | undefined;
  readonly discount?: DiscountBand | undefined;
  readonly sort?: InventorySort | undefined;
  /** 1-based page. A page past the end returns the last page. */
  readonly page?: number | undefined;
  /**
   * Vehicles per page. The local stock gives every match on one page when it is
   * omitted, but a service may use its own limit, so ask for the size you need.
   */
  readonly pageSize?: number | undefined;
}

export interface SearchResult {
  /** The vehicles on the returned page. */
  readonly items: readonly VehicleSummary[];
  /** Every match, across all pages. */
  readonly total: number;
  /** The page actually returned (clamped to the last page). */
  readonly page: number;
  readonly pageCount: number;
  /** Set when the keyword named one existing stock ID, so the interface can confirm the exact match. */
  readonly matchedStockId: StockId | null;
}

/** The answer for several stock IDs. Every ID asked for is in exactly one of the three lists. */
export interface VehicleBatch {
  /** The vehicles found, in the order asked for. */
  readonly vehicles: readonly VehicleSummary[];
  /** Not listed any more. */
  readonly missing: readonly StockId[];
  /** Could not be loaded or read this time. They may still be listed. */
  readonly failed: readonly StockId[];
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
  /** One request for a comparison or a saved list. It rejects only when nothing could be loaded. */
  getByStockIds(stockIds: readonly StockId[], signal?: AbortSignal): Promise<VehicleBatch>;
  listCollection(name: CollectionName, signal?: AbortSignal): Promise<readonly VehicleSummary[]>;
}
