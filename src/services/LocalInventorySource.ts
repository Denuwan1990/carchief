import {
  comparablePrice,
  comparePriceAscending,
  matchesDiscount,
  resolveStockId,
  toWesternDigits,
  validateRange,
  type NumericRange,
  type StockId,
  type VehicleSummary,
} from '@/domain';
import { collections as defaultCollections, demoVehicles } from '@/data';

import {
  InventoryError,
  type CollectionName,
  type InventoryQuery,
  type InventorySort,
  type InventorySource,
  type SearchResult,
  type VehicleBatch,
} from './InventorySource';
import { Simulation, type SimulationOptions } from './simulation';

export interface LocalInventorySourceOptions {
  readonly vehicles?: readonly VehicleSummary[] | undefined;
  readonly collections?: Readonly<Record<CollectionName, readonly StockId[]>> | undefined;
  /** Collections that return no vehicles, to show empty states. */
  readonly emptyCollections?: readonly CollectionName[] | undefined;
  readonly simulation?: SimulationOptions | undefined;
}

const inRange = (value: number, range: NumericRange | undefined) =>
  !range || ((range.from === null || value >= range.from) && (range.to === null || value <= range.to));

/** True when no values are chosen, or the value is one of them. */
const anyOf = <T>(chosen: readonly T[] | undefined, value: T | undefined) =>
  !chosen || chosen.length === 0 || (value !== undefined && chosen.includes(value));

/** Cuts one page out of the sorted matches; a page past the end gives the last page. */
function paginate(
  items: readonly VehicleSummary[],
  query: InventoryQuery,
  matchedStockId: StockId | null,
): SearchResult {
  const size =
    query.pageSize !== undefined && query.pageSize > 0 ? query.pageSize : Math.max(items.length, 1);
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(Math.max(1, Math.trunc(query.page ?? 1)), pageCount);
  const slice = items.slice((page - 1) * size, page * size);
  return Object.freeze({
    items: Object.freeze(slice),
    total: items.length,
    page,
    pageCount,
    matchedStockId,
  });
}

const sorters: Record<
  Exclude<InventorySort, 'recommended'>,
  (a: VehicleSummary, b: VehicleSummary) => number
> = {
  priceLowToHigh: (a, b) => comparePriceAscending(a.price, b.price),
  priceHighToLow: (a, b) => {
    const left = comparablePrice(a.price);
    const right = comparablePrice(b.price);
    if (left === null || right === null) return comparePriceAscending(a.price, b.price);
    return right - left;
  },
  newestYear: (a, b) => b.year - a.year,
  lowestMileage: (a, b) => a.mileageKm - b.mileageKm,
};

/** InventorySource over the typed demonstration fixtures, with optional deterministic simulation. */
export class LocalInventorySource implements InventorySource {
  private readonly vehicles: readonly VehicleSummary[];
  private readonly collections: Readonly<Record<CollectionName, readonly StockId[]>>;
  private readonly emptyCollections: ReadonlySet<CollectionName>;
  private readonly simulation: Simulation;

  constructor(options: LocalInventorySourceOptions = {}) {
    this.vehicles = options.vehicles ?? demoVehicles;
    this.collections = options.collections ?? defaultCollections;
    this.emptyCollections = new Set(options.emptyCollections ?? []);
    this.simulation = new Simulation(options.simulation);
  }

  search(query: InventoryQuery, signal?: AbortSignal): Promise<SearchResult> {
    return this.respond('search', signal, () => this.runSearch(query));
  }

  getByStockId(stockId: StockId, signal?: AbortSignal): Promise<VehicleSummary | null> {
    return this.respond(
      'getByStockId',
      signal,
      () => this.vehicles.find((v) => v.stockId === stockId) ?? null,
    );
  }

  getByStockIds(stockIds: readonly StockId[], signal?: AbortSignal): Promise<VehicleBatch> {
    return this.respond('getByStockIds', signal, () => {
      const vehicles = stockIds.flatMap((id) => this.vehicles.find((v) => v.stockId === id) ?? []);
      const found = new Set(vehicles.map((vehicle) => vehicle.stockId));
      return Object.freeze({
        vehicles: Object.freeze(vehicles),
        missing: Object.freeze(stockIds.filter((id) => !found.has(id))),
        failed: Object.freeze([]),
      });
    });
  }

  listCollection(name: CollectionName, signal?: AbortSignal): Promise<readonly VehicleSummary[]> {
    return this.respond('listCollection', signal, () => {
      if (this.emptyCollections.has(name)) return Object.freeze([]);
      const items = this.collections[name].flatMap((id) => this.vehicles.filter((v) => v.stockId === id));
      return Object.freeze(items);
    });
  }

  private respond<T>(operation: string, signal: AbortSignal | undefined, produce: () => T): Promise<T> {
    return this.simulation.run(
      operation,
      signal,
      produce,
      () => new InventoryError('unavailable', 'Vehicle data is temporarily unavailable.'),
    );
  }

  private runSearch(query: InventoryQuery): SearchResult {
    for (const range of [query.year, query.priceUsd]) {
      if (range && !validateRange(range).valid) {
        throw new InventoryError('invalidQuery', 'A range in the search is not valid.');
      }
    }
    const keyword = query.keyword?.trim() ?? '';
    const stockId = resolveStockId(
      keyword,
      this.vehicles.map((vehicle) => vehicle.stockId),
    );
    if (stockId !== null) {
      const match = this.vehicles.filter((vehicle) => vehicle.stockId === stockId);
      return paginate(match, query, match.length > 0 ? stockId : null);
    }
    const words = toWesternDigits(keyword).toLocaleLowerCase('en').split(/\s+/).filter(Boolean);
    const matches = this.vehicles.filter((vehicle) => {
      const text = [vehicle.make, vehicle.model, vehicle.variant ?? ''].join(' ').toLocaleLowerCase('en');
      // A year must match whole: "20" means the variant 20Xi, not every year since 2000.
      const year = String(vehicle.year);
      if (!words.every((word) => word === year || text.includes(word))) return false;
      if (query.make && vehicle.make !== query.make) return false;
      if (query.model && vehicle.model !== query.model) return false;
      if (query.bodyType && vehicle.bodyType !== query.bodyType) return false;
      if (!inRange(vehicle.year, query.year)) return false;
      if (query.priceUsd) {
        const price = comparablePrice(vehicle.price);
        if (price === null || !inRange(price, query.priceUsd)) return false;
      }
      if (!anyOf(query.fuels, vehicle.fuel)) return false;
      if (!anyOf(query.transmissions, vehicle.transmission)) return false;
      if (!anyOf(query.colours, vehicle.colour)) return false;
      if (!anyOf(query.steerings, vehicle.steering)) return false;
      if (!anyOf(query.sourceCountries, vehicle.sourceCountryCode)) return false;
      if (!anyOf(query.stockLocations, vehicle.stockLocationCountryCode)) return false;
      if (query.mileageMaxKm !== undefined && vehicle.mileageKm > query.mileageMaxKm) return false;
      if (query.discount !== undefined && !matchesDiscount(vehicle.price, query.discount)) return false;
      return true;
    });
    const sort = query.sort ?? 'recommended';
    const items = sort === 'recommended' ? matches : [...matches].sort(sorters[sort]);
    return paginate(items, query, null);
  }
}
