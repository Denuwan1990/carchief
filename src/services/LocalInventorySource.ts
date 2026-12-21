import {
  comparablePrice,
  comparePriceAscending,
  parseStockId,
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
    const stockId = keyword === '' ? null : parseStockId(keyword);
    if (stockId !== null) {
      const match = this.vehicles.filter((vehicle) => vehicle.stockId === stockId);
      return Object.freeze({
        items: Object.freeze(match),
        total: match.length,
        matchedStockId: match.length > 0 ? stockId : null,
      });
    }
    const words = keyword.toLocaleLowerCase('en').split(/\s+/).filter(Boolean);
    const matches = this.vehicles.filter((vehicle) => {
      const text = [vehicle.make, vehicle.model, vehicle.variant ?? ''].join(' ').toLocaleLowerCase('en');
      if (!words.every((word) => text.includes(word))) return false;
      if (query.make && vehicle.make !== query.make) return false;
      if (query.model && vehicle.model !== query.model) return false;
      if (query.bodyType && vehicle.bodyType !== query.bodyType) return false;
      if (!inRange(vehicle.year, query.year)) return false;
      if (query.priceUsd) {
        const price = comparablePrice(vehicle.price);
        if (price === null || !inRange(price, query.priceUsd)) return false;
      }
      return true;
    });
    const sort = query.sort ?? 'recommended';
    const items = sort === 'recommended' ? matches : [...matches].sort(sorters[sort]);
    return Object.freeze({ items: Object.freeze(items), total: items.length, matchedStockId: null });
  }
}
