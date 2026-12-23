import {
  bodyTypeOrder,
  cleanText,
  colourOrder,
  discountBands,
  fuelOrder,
  isStockId,
  steeringOrder,
  transmissionOrder,
  validatePrice,
  type Availability,
  type CatalogueMake,
  type CatalogueOption,
  type CurrencyDefinition,
  type Port,
  type PriceBand,
  type PriceState,
  type SearchCatalogue,
  type StockId,
  type VehicleImage,
  type VehicleSummary,
} from '@/domain';

import type { SearchResult, VehicleBatch } from '../InventorySource';
import type { ReferenceData } from '../ReferenceData';
import type { RequestConfirmation } from '../requestService';

/*
 * From the JSON of the API contract (docs/api/openapi.yaml) to domain values.
 * After this file everything trusts the types, so nothing passes unchecked:
 *
 * - a required value that cannot be read makes its record unreadable;
 * - an optional value that cannot be read is left out;
 * - one unreadable record is left out of a list, and never takes the list with it.
 *
 * Errors name the field and never its value.
 */

type JsonRecord = Readonly<Record<string, unknown>>;
type Read<T> = (value: unknown) => T | undefined;

function record(value: unknown, name = 'answer'): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new TypeError(`Unreadable field: ${name}`);
  return value as JsonRecord;
}

/** The value of a field that must be there. */
function need<T>(from: JsonRecord, key: string, read: Read<T>): T {
  const value = read(from[key]);
  if (value === undefined) throw new TypeError(`Unreadable field: ${key}`);
  return value;
}

/** The field as a property to spread, or nothing. */
function optional<K extends string, T>(from: JsonRecord, key: K, read: Read<T>): Partial<Record<K, T>> {
  const value = read(from[key]);
  return value === undefined ? {} : ({ [key]: value } as Record<K, T>);
}

/** Every element that can be read. The value itself must be a list. */
function list<T>(from: JsonRecord, key: string, read: Read<T>): T[] {
  const values = from[key];
  if (!Array.isArray(values)) throw new TypeError(`Unreadable field: ${key}`);
  return (values as unknown[]).flatMap((value) => {
    const item = attempt(read, value);
    return item === undefined ? [] : [item];
  });
}

/** The same for a list that the site cannot work without: when nothing in it can be read, it is not an empty list. */
function neededList<T>(from: JsonRecord, key: string, read: Read<T>): T[] {
  const items = list(from, key, read);
  if (items.length === 0 && (from[key] as unknown[]).length > 0)
    throw new TypeError(`Unreadable field: ${key}`);
  return items;
}

function attempt<T>(read: Read<T>, value: unknown): T | undefined {
  try {
    return read(value);
  } catch {
    return undefined;
  }
}

/** Keeps the first of each key: a page uses these values as identities. */
function unique<T>(items: readonly T[], keyOf: (item: T) => string): T[] {
  return [...new Map(items.toReversed().map((item) => [keyOf(item), item])).values()].toReversed();
}

const integer =
  (min: number, max = Number.MAX_SAFE_INTEGER): Read<number> =>
  (value) =>
    Number.isInteger(value) && (value as number) >= min && (value as number) <= max
      ? (value as number)
      : undefined;

const text =
  (max: number, min = 1): Read<string> =>
  (value) => {
    if (typeof value !== 'string') return undefined;
    const cleaned = cleanText(value);
    const { length } = Array.from(cleaned);
    return length >= min && length <= max ? cleaned : undefined;
  };

const matching =
  (pattern: RegExp): Read<string> =>
  (value) =>
    typeof value === 'string' && pattern.test(value) ? value : undefined;

const oneOf =
  <T extends string>(values: readonly T[]): Read<T> =>
  (value) =>
    values.find((known) => known === value);

const boolean: Read<boolean> = (value) => (typeof value === 'boolean' ? value : undefined);
const stockId: Read<StockId> = (value) => (typeof value === 'string' && isStockId(value) ? value : undefined);
const country = matching(/^[A-Z]{2}$/);
const count = integer(0);
const name = text(60);
const availabilities: readonly Availability[] = ['inStock', 'reserved', 'unavailable'];

/** HTTPS or a path on this site. Never a script, a plain HTTP address or an address without a scheme. */
const imageUrl: Read<string> = (value) =>
  typeof value === 'string' &&
  value.length <= 2048 &&
  /^(?:https:\/\/[^\s\\/]|\/(?![/\\]))[^\s\\]*$/.test(value)
    ? value
    : undefined;

const priceKinds: readonly PriceState['kind'][] = ['known', 'discounted', 'onRequest', 'unknown'];

function price(value: unknown): PriceState {
  const from = record(value, 'price');
  const kind = need(from, 'kind', oneOf(priceKinds));
  if (kind === 'onRequest' || kind === 'unknown') return { kind };
  const amountUsd = need(from, 'amountUsd', integer(1));
  const state: PriceState =
    kind === 'known'
      ? { kind: 'known', amountUsd }
      : { kind: 'discounted', amountUsd, previousUsd: need(from, 'previousUsd', integer(1)) };
  if (validatePrice(state).length > 0) throw new TypeError('Unreadable field: price');
  return state;
}

const imageTypes = ['image/avif', 'image/webp', 'image/jpeg'] as const;

function image(value: unknown): VehicleImage {
  const from = record(value, 'image');
  const alternatives =
    from.alternatives === undefined
      ? []
      : list(from, 'alternatives', (item) => {
          const alternative = record(item);
          return {
            url: need(alternative, 'url', imageUrl),
            width: need(alternative, 'width', integer(1)),
            type: need(alternative, 'mediaType', oneOf(imageTypes)),
          };
        });
  const sources = imageTypes.flatMap((type) => {
    const files = alternatives.filter((alternative) => alternative.type === type);
    if (files.length === 0) return [];
    return [{ type, srcSet: files.map(({ url, width }) => `${url} ${width}w`).join(', ') }];
  });
  return {
    src: need(from, 'url', imageUrl),
    width: need(from, 'width', integer(1)),
    height: need(from, 'height', integer(1)),
    // In doubt the photograph is representative, and the page says so.
    isActualVehicle: from.isActualVehicle === true,
    ...(sources.length === 0 ? {} : { sources }),
  };
}

export function decodeVehicle(value: unknown): VehicleSummary {
  const from = record(value, 'vehicle');
  return {
    stockId: need(from, 'stockId', stockId),
    make: need(from, 'make', name),
    model: need(from, 'model', name),
    ...optional(from, 'variant', text(80)),
    year: need(from, 'year', integer(1900, 2100)),
    bodyType: need(from, 'bodyType', oneOf(bodyTypeOrder)),
    fuel: need(from, 'fuel', oneOf(fuelOrder)),
    transmission: need(from, 'transmission', oneOf(transmissionOrder)),
    mileageKm: need(from, 'mileageKm', count),
    ...optional(from, 'engineCc', integer(1)),
    price: need(from, 'price', price),
    availability: need(from, 'availability', oneOf(availabilities)),
    isNewArrival: need(from, 'isNewArrival', boolean),
    stockLocationCountryCode: need(from, 'stockLocationCountryCode', country),
    ...optional(from, 'sourceCountryCode', country),
    ...optional(from, 'colour', oneOf(colourOrder)),
    ...optional(from, 'steering', oneOf(steeringOrder)),
    ...optional(from, 'image', (picture) => attempt(image, picture)),
  };
}

const readVehicles = (from: JsonRecord): VehicleSummary[] =>
  unique(list(from, 'items', decodeVehicle), (vehicle) => vehicle.stockId);

/** The vehicles that can be read. When there are some and none can be, an empty list would say something untrue. */
function vehicles(from: JsonRecord): readonly VehicleSummary[] {
  const items = readVehicles(from);
  if (items.length === 0 && (from.items as unknown[]).length > 0)
    throw new TypeError('Unreadable field: items');
  return Object.freeze(items);
}

export function decodeSearchResult(value: unknown): SearchResult {
  const from = record(value);
  const pageCount = need(from, 'pageCount', integer(1));
  return Object.freeze({
    items: vehicles(from),
    total: need(from, 'total', count),
    page: need(from, 'page', integer(1, pageCount)),
    pageCount,
    matchedStockId: from.matchedStockId === null ? null : need(from, 'matchedStockId', stockId),
  });
}

export function decodeCollection(value: unknown): readonly VehicleSummary[] {
  return vehicles(record(value));
}

/** What arrived. The adapter compares it with what was asked for, so an unreadable vehicle counts as failed. */
export function decodeBatch(value: unknown): Pick<VehicleBatch, 'vehicles' | 'missing'> {
  const from = record(value);
  return { vehicles: readVehicles(from), missing: list(from, 'missing', stockId) };
}

function options<T extends string>(from: JsonRecord, key: string, read: Read<T>): CatalogueOption<T>[] {
  const items = list(from, key, (item) => {
    const option = record(item);
    return { value: need(option, 'value', read), count: need(option, 'count', count) };
  });
  return unique(items, (option) => option.value);
}

const named = (value: unknown) => {
  const from = record(value);
  return { name: need(from, 'name', name), count: need(from, 'count', count) };
};

const make: Read<CatalogueMake> = (value) => ({
  ...named(value),
  models: unique(list(record(value), 'models', named), (model) => model.name),
});

const priceBand: Read<PriceBand> = (value) => {
  const from = record(value);
  const vehicleCount = need(from, 'count', count);
  if (from.minUsd === null) return { minUsd: null, maxUsd: need(from, 'maxUsd', count), count: vehicleCount };
  if (from.maxUsd === null) return { minUsd: need(from, 'minUsd', count), maxUsd: null, count: vehicleCount };
  return undefined;
};

function catalogue(value: unknown): SearchCatalogue {
  const from = record(value, 'catalogue');
  return {
    total: need(from, 'total', count),
    newestYear: from.newestYear === null ? null : need(from, 'newestYear', integer(1900, 2100)),
    makes: unique(neededList(from, 'makes', make), (entry) => entry.name),
    bodyTypes: options(from, 'bodyTypes', oneOf(bodyTypeOrder)).map((option) => ({
      bodyType: option.value,
      count: option.count,
    })),
    fuels: options(from, 'fuels', oneOf(fuelOrder)),
    transmissions: options(from, 'transmissions', oneOf(transmissionOrder)),
    colours: options(from, 'colours', oneOf(colourOrder)),
    steerings: options(from, 'steerings', oneOf(steeringOrder)),
    sourceCountries: options(from, 'sourceCountries', country),
    stockLocations: options(from, 'stockLocations', country),
    discounts: options(from, 'discounts', oneOf(discountBands)),
    priceBands: list(from, 'priceBands', priceBand),
    // An ID that cannot be read makes the list shorter than the total, so it no longer counts as complete.
    ...(from.stockIds === undefined ? {} : { stockIds: [...new Set(list(from, 'stockIds', stockId))] }),
  };
}

const currency: Read<CurrencyDefinition> = (value) => {
  const from = record(value);
  return {
    code: need(from, 'code', matching(/^[A-Z]{3}$/)),
    ratePerUsd: need(from, 'ratePerUsd', (rate) =>
      typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : undefined,
    ),
    roundingStep: need(from, 'roundingStep', integer(1)),
  };
};

const port: Read<Port> = (value) => {
  const from = record(value);
  return {
    id: need(from, 'id', matching(/^[A-Z]{2}[A-Z2-9]{3}$/)),
    countryCode: need(from, 'countryCode', country),
    name: need(from, 'name', text(80)),
  };
};

export function decodeReferenceData(value: unknown): ReferenceData {
  const from = record(value);
  // Read strictly: the forms tell the visitor where the request goes before anything is sent.
  const requestMode = need(from, 'isTestSystem', boolean) ? 'testSystem' : 'live';
  const currencies = unique(list(from, 'currencies', currency), (entry) => entry.code);
  if (!currencies.some((entry) => entry.code === 'USD' && entry.ratePerUsd === 1))
    throw new TypeError('Unreadable field: currencies (USD at the rate 1)');
  const destinations = record(from.destinations, 'destinations');
  const countryCodes = [...new Set(neededList(destinations, 'countries', country))];
  const ports = unique(neededList(destinations, 'ports', port), (entry) => entry.id);
  return {
    catalogue: catalogue(from.catalogue),
    currencies,
    countryCodes,
    ports: ports.filter((entry) => countryCodes.includes(entry.countryCode)),
    requestMode,
  };
}

export function decodeConfirmation(value: unknown): RequestConfirmation {
  const from = record(value);
  return {
    reference: need(from, 'reference', text(40, 6)),
    isSimulated: need(from, 'isSimulated', boolean),
  };
}
