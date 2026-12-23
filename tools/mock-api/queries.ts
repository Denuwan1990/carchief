import {
  bodyTypeOrder,
  colourOrder,
  discountBands,
  fuelOrder,
  latestVehicleYear,
  steeringOrder,
  transmissionOrder,
  type StockId,
} from '../../src/domain';
import type { InventoryQuery, InventorySort } from '../../src/services';
import { Refusal, type FieldCode } from './problems';

/** The form of a stock ID in the contract. It is wider than the two forms of the demonstration stock. */
export const stockIdPattern = /^(?=.*[0-9])[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
export const isStockIdForm = (value: string): value is StockId =>
  value.length >= 3 && value.length <= 20 && stockIdPattern.test(value);

const sorts: readonly InventorySort[] = [
  'recommended',
  'priceLowToHigh',
  'priceHighToLow',
  'newestYear',
  'lowestMileage',
];

export const oldestYear = 1990;

/** Reads query parameters strictly: whatever is unknown, repeated by mistake or out of range is a 400. */
class QueryReader {
  private readonly parameters: URLSearchParams;

  constructor(search: string, names: readonly string[]) {
    this.parameters = new URLSearchParams(search);
    for (const name of new Set(this.parameters.keys())) {
      // A name that was not expected is given back only when it is short.
      if (!names.includes(name)) this.refuse(name.length < 50 ? name : '', 'not_allowed');
    }
  }

  refuse(name: string, code: FieldCode): never {
    throw new Refusal('/problems/invalid-query', [{ pointer: `?${name}`, code }]);
  }

  one(name: string): string | undefined {
    const [value, ...others] = this.parameters.getAll(name);
    if (others.length > 0) this.refuse(name, 'not_allowed');
    return value;
  }

  text(name: string, min: number, max: number): string | undefined {
    const value = this.one(name);
    if (value === undefined) return undefined;
    const { length } = Array.from(value);
    if (length < min) this.refuse(name, 'required');
    if (length > max) this.refuse(name, 'too_long');
    return value;
  }

  integer(name: string, min: number, max: number): number | undefined {
    const value = this.one(name);
    if (value === undefined) return undefined;
    if (!/^\d{1,9}$/.test(value)) this.refuse(name, 'invalid_format');
    const number = Number(value);
    if (number < min || number > max) this.refuse(name, 'out_of_range');
    return number;
  }

  option<T extends string>(name: string, options: readonly T[]): T | undefined {
    const value = this.one(name);
    if (value === undefined) return undefined;
    return options.find((option) => option === value) ?? this.refuse(name, 'invalid_format');
  }

  list<T extends string>(name: string, max: number, isValid: (value: string) => value is T): readonly T[] {
    const values = this.parameters.getAll(name);
    if (new Set(values).size !== values.length) this.refuse(name, 'not_allowed');
    if (values.length > max) this.refuse(name, 'out_of_range');
    return values.map((value) => (isValid(value) ? value : this.refuse(name, 'invalid_format')));
  }

  range(from: string, to: string, min: number, max: number) {
    const range = { from: this.integer(from, min, max) ?? null, to: this.integer(to, min, max) ?? null };
    if (range.from === null && range.to === null) return undefined;
    if (range.from !== null && range.to !== null && range.from > range.to) this.refuse(to, 'inverted_range');
    return range;
  }
}

const oneOf =
  <T extends string>(options: readonly T[]) =>
  (value: string): value is T =>
    (options as readonly string[]).includes(value);
const isCountryCode = (value: string): value is string => /^[A-Z]{2}$/.test(value);

const searchParameters = [
  'q',
  'make',
  'model',
  'bodyType',
  'yearFrom',
  'yearTo',
  'priceMinUsd',
  'priceMaxUsd',
  'mileageMaxKm',
  'fuel',
  'transmission',
  'colour',
  'steering',
  'sourceCountry',
  'stockLocation',
  'discount',
  'sort',
  'page',
  'pageSize',
];

export function readSearch(search: string): InventoryQuery {
  const query = new QueryReader(search, searchParameters);
  return {
    keyword: query.text('q', 0, 100),
    make: query.text('make', 1, 60),
    model: query.text('model', 1, 60),
    bodyType: query.option('bodyType', bodyTypeOrder),
    year: query.range('yearFrom', 'yearTo', oldestYear, latestVehicleYear(new Date())),
    priceUsd: query.range('priceMinUsd', 'priceMaxUsd', 0, 500_000),
    mileageMaxKm: query.integer('mileageMaxKm', 0, 1_000_000),
    fuels: query.list('fuel', 5, oneOf(fuelOrder)),
    transmissions: query.list('transmission', 3, oneOf(transmissionOrder)),
    colours: query.list('colour', 9, oneOf(colourOrder)),
    steerings: query.list('steering', 2, oneOf(steeringOrder)),
    sourceCountries: query.list('sourceCountry', 50, isCountryCode),
    stockLocations: query.list('stockLocation', 50, isCountryCode),
    discount: query.option('discount', discountBands),
    sort: query.option('sort', sorts),
    page: query.integer('page', 1, 999) ?? 1,
    pageSize: query.integer('pageSize', 1, 48) ?? 12,
  };
}

export function readBatch(search: string): readonly StockId[] {
  const query = new QueryReader(search, ['ids']);
  const ids = query.list('ids', 50, isStockIdForm);
  return ids.length === 0 ? query.refuse('ids', 'required') : ids;
}

/** For a path that takes no parameter. */
export function readNothing(search: string): void {
  new QueryReader(search, []);
}
