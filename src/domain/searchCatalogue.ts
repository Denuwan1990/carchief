import {
  colourOrder,
  discountBands,
  fuelOrder,
  matchesDiscount,
  steeringOrder,
  transmissionOrder,
  type DiscountBand,
} from './filters';
import { comparablePrice } from './price';
import type { StockId } from './stockId';
import type { BodyType, FuelType, Steering, Transmission, VehicleColour, VehicleSummary } from './vehicle';

export interface CatalogueModel {
  readonly name: string;
  readonly count: number;
}

export interface CatalogueMake {
  readonly name: string;
  readonly count: number;
  readonly models: readonly CatalogueModel[];
}

/** An option value in stock and how many vehicles have it. */
export interface CatalogueOption<T extends string> {
  readonly value: T;
  readonly count: number;
}

/**
 * A price shortcut: "up to" or "and above", so it has exactly one limit, in
 * USD and included. Bands may overlap. `count` leaves out vehicles without a
 * public price.
 */
export type PriceBand =
  | { readonly minUsd: null; readonly maxUsd: number; readonly count: number }
  | { readonly minUsd: number; readonly maxUsd: null; readonly count: number };

/**
 * What the search interface may offer and validate against: the options in
 * stock with their counts, and the price shortcuts. It describes the inventory,
 * so a value in a URL or a draft can be checked against what actually exists.
 */
export interface SearchCatalogue {
  readonly makes: readonly CatalogueMake[];
  readonly bodyTypes: readonly { readonly bodyType: BodyType; readonly count: number }[];
  readonly fuels: readonly CatalogueOption<FuelType>[];
  readonly transmissions: readonly CatalogueOption<Transmission>[];
  readonly colours: readonly CatalogueOption<VehicleColour>[];
  readonly steerings: readonly CatalogueOption<Steering>[];
  /** ISO country codes, ordered by code; names are localised by the interface. */
  readonly sourceCountries: readonly CatalogueOption<string>[];
  readonly stockLocations: readonly CatalogueOption<string>[];
  /** Reduced prices per discount band; `any` counts every reduced price. Empty bands are left out. */
  readonly discounts: readonly CatalogueOption<DiscountBand>[];
  readonly priceBands: readonly PriceBand[];
  /**
   * Stock IDs to suggest while typing. A service with a large stock leaves them
   * out. Use `completeStockIds` before concluding anything from an ID that is not here.
   */
  readonly stockIds?: readonly StockId[] | undefined;
  /** Newest model year in stock, or null for an empty inventory. Year lists never end before it. */
  readonly newestYear: number | null;
  readonly total: number;
}

/** Display order of body types in filters and shortcuts. */
export const bodyTypeOrder: readonly BodyType[] = [
  'hatchback',
  'sedan',
  'wagon',
  'suv',
  'mpv',
  'van',
  'pickup',
  'coupe',
];

/** Limits of the price shortcuts, in USD: up to each one, and above the last. */
const priceLimitsUsd = [10000, 20000, 30000] as const;

function countPriceBands(vehicles: readonly VehicleSummary[]): PriceBand[] {
  const prices = vehicles.flatMap((vehicle) => comparablePrice(vehicle.price) ?? []);
  const last = priceLimitsUsd[2];
  return [
    ...priceLimitsUsd.map((maxUsd) => ({
      minUsd: null,
      maxUsd,
      count: prices.filter((price) => price <= maxUsd).length,
    })),
    { minUsd: last, maxUsd: null, count: prices.filter((price) => price >= last).length },
  ];
}

/** Counts the values present, in the given order (or by value when no order is given). */
function countOptions<T extends string>(
  values: readonly (T | undefined)[],
  order?: readonly T[],
): CatalogueOption<T>[] {
  const counts = new Map<T, number>();
  for (const value of values) if (value !== undefined) counts.set(value, (counts.get(value) ?? 0) + 1);
  const keys = order ?? [...counts.keys()].sort();
  return keys.flatMap((value) => {
    const count = counts.get(value) ?? 0;
    return count > 0 ? [{ value, count }] : [];
  });
}

const byName = (a: { readonly name: string }, b: { readonly name: string }) =>
  a.name.localeCompare(b.name, 'en');

export function buildSearchCatalogue(vehicles: readonly VehicleSummary[]): SearchCatalogue {
  const makes = new Map<string, Map<string, number>>();
  const bodyCounts = new Map<BodyType, number>();
  for (const vehicle of vehicles) {
    const models = makes.get(vehicle.make) ?? new Map<string, number>();
    models.set(vehicle.model, (models.get(vehicle.model) ?? 0) + 1);
    makes.set(vehicle.make, models);
    bodyCounts.set(vehicle.bodyType, (bodyCounts.get(vehicle.bodyType) ?? 0) + 1);
  }
  return {
    makes: [...makes]
      .map(([name, models]) => {
        const list = [...models].map(([model, count]) => ({ name: model, count })).sort(byName);
        return { name, models: list, count: list.reduce((sum, model) => sum + model.count, 0) };
      })
      .sort(byName),
    bodyTypes: bodyTypeOrder.flatMap((bodyType) => {
      const count = bodyCounts.get(bodyType) ?? 0;
      return count > 0 ? [{ bodyType, count }] : [];
    }),
    fuels: countOptions(
      vehicles.map((vehicle) => vehicle.fuel),
      fuelOrder,
    ),
    transmissions: countOptions(
      vehicles.map((vehicle) => vehicle.transmission),
      transmissionOrder,
    ),
    colours: countOptions(
      vehicles.map((vehicle) => vehicle.colour),
      colourOrder,
    ),
    steerings: countOptions(
      vehicles.map((vehicle) => vehicle.steering),
      steeringOrder,
    ),
    sourceCountries: countOptions(vehicles.map((vehicle) => vehicle.sourceCountryCode)),
    stockLocations: countOptions(vehicles.map((vehicle) => vehicle.stockLocationCountryCode)),
    discounts: discountBands.flatMap((band) => {
      const count = vehicles.filter((vehicle) => matchesDiscount(vehicle.price, band)).length;
      return count > 0 ? [{ value: band, count }] : [];
    }),
    priceBands: countPriceBands(vehicles),
    newestYear: vehicles.length === 0 ? null : Math.max(...vehicles.map((vehicle) => vehicle.year)),
    stockIds: vehicles.map((vehicle) => vehicle.stockId),
    total: vehicles.length,
  };
}

/**
 * The stock IDs when the list names every vehicle, otherwise null. Only a
 * complete list can say that an ID does not exist, or that six digits belong
 * to one vehicle.
 */
export function completeStockIds(catalogue: SearchCatalogue): readonly StockId[] | null {
  const { stockIds, total } = catalogue;
  return stockIds !== undefined && stockIds.length >= total ? stockIds : null;
}

const same = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base' }) === 0;

/** The catalogue entry for a make, matched without regard to case. */
export function findMake(catalogue: SearchCatalogue, make: string): CatalogueMake | null {
  return catalogue.makes.find((entry) => same(entry.name, make)) ?? null;
}

/**
 * The catalogue spelling of a make, a model, or a make with its model that a
 * typed text names in full, or null. The answer never holds the visitor's own text.
 */
export function findNamedVehicle(catalogue: SearchCatalogue, text: string): string | null {
  for (const make of catalogue.makes) {
    if (same(make.name, text)) return make.name;
    for (const model of make.models) {
      if (same(model.name, text)) return model.name;
      const full = `${make.name} ${model.name}`;
      if (same(full, text)) return full;
    }
  }
  return null;
}

/** The catalogue spelling of a model that belongs to the make, or null. */
export function findModel(catalogue: SearchCatalogue, make: string, model: string): string | null {
  return findMake(catalogue, make)?.models.find((entry) => same(entry.name, model))?.name ?? null;
}
