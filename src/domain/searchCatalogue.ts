import { comparablePrice } from './price';
import type { StockId } from './stockId';
import type { BodyType, VehicleSummary } from './vehicle';

export interface CatalogueModel {
  readonly name: string;
  readonly count: number;
}

export interface CatalogueMake {
  readonly name: string;
  readonly count: number;
  readonly models: readonly CatalogueModel[];
}

/**
 * What the search interface may offer and validate against: makes with their
 * models, body types in stock and the known prices (for shortcut counts).
 * Built from the inventory, so a value in a URL or a draft can be checked
 * against what actually exists.
 */
export interface SearchCatalogue {
  readonly makes: readonly CatalogueMake[];
  readonly bodyTypes: readonly { readonly bodyType: BodyType; readonly count: number }[];
  /** Comparable prices in USD. Vehicles without a public price are left out, never counted as zero. */
  readonly knownPricesUsd: readonly number[];
  readonly stockIds: readonly StockId[];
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

const byName = (a: { readonly name: string }, b: { readonly name: string }) =>
  a.name.localeCompare(b.name, 'en');

export function buildSearchCatalogue(vehicles: readonly VehicleSummary[]): SearchCatalogue {
  const makes = new Map<string, Map<string, number>>();
  const bodyCounts = new Map<BodyType, number>();
  const knownPricesUsd: number[] = [];
  for (const vehicle of vehicles) {
    const models = makes.get(vehicle.make) ?? new Map<string, number>();
    models.set(vehicle.model, (models.get(vehicle.model) ?? 0) + 1);
    makes.set(vehicle.make, models);
    bodyCounts.set(vehicle.bodyType, (bodyCounts.get(vehicle.bodyType) ?? 0) + 1);
    const price = comparablePrice(vehicle.price);
    if (price !== null) knownPricesUsd.push(price);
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
    knownPricesUsd,
    stockIds: vehicles.map((vehicle) => vehicle.stockId),
    total: vehicles.length,
  };
}

const same = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base' }) === 0;

/** The catalogue entry for a make, matched without regard to case. */
export function findMake(catalogue: SearchCatalogue, make: string): CatalogueMake | null {
  return catalogue.makes.find((entry) => same(entry.name, make)) ?? null;
}

/** The catalogue spelling of a model that belongs to the make, or null. */
export function findModel(catalogue: SearchCatalogue, make: string, model: string): string | null {
  return findMake(catalogue, make)?.models.find((entry) => same(entry.name, model))?.name ?? null;
}
