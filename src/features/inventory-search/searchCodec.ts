import {
  bodyTypeOrder,
  cleanText,
  colourOrder,
  completeStockIds,
  discountBands,
  findMake,
  findModel,
  fuelOrder,
  latestVehicleYear,
  mileageStepsKm,
  resolveStockId,
  steeringOrder,
  transmissionOrder,
  validateRange,
  type BodyType,
  type DiscountBand,
  type FuelType,
  type NumericRange,
  type SearchCatalogue,
  type Steering,
  type StockId,
  type Transmission,
  type VehicleColour,
} from '@/domain';
import type { InventoryQuery, InventorySort } from '@/services';

/**
 * The applied search: the single source of truth for results, held in the
 * home page's query string. Pure parse and serialise functions keep the URL
 * contract testable. Nothing personal ever goes in it.
 */
export interface AppliedSearch {
  readonly keyword: string | null;
  readonly make: string | null;
  readonly model: string | null;
  readonly bodyType: BodyType | null;
  readonly year: NumericRange;
  /** In the base currency (USD), whatever currency the visitor displays. */
  readonly priceUsd: NumericRange;
  /** More filters. Within one list any value matches; lists are kept in option order. */
  readonly fuels: readonly FuelType[];
  readonly transmissions: readonly Transmission[];
  readonly mileageMaxKm: number | null;
  readonly colours: readonly VehicleColour[];
  readonly steerings: readonly Steering[];
  readonly discount: DiscountBand | null;
  /** ISO country codes. */
  readonly sourceCountries: readonly string[];
  readonly stockLocations: readonly string[];
  readonly sort: InventorySort;
  /** 1-based results page. Any change of filter or sort starts again at page 1. */
  readonly page: number;
}

export const emptySearch: AppliedSearch = {
  keyword: null,
  make: null,
  model: null,
  bodyType: null,
  year: { from: null, to: null },
  priceUsd: { from: null, to: null },
  fuels: [],
  transmissions: [],
  mileageMaxKm: null,
  colours: [],
  steerings: [],
  discount: null,
  sourceCountries: [],
  stockLocations: [],
  sort: 'recommended',
  page: 1,
};

export const inventorySorts: readonly InventorySort[] = [
  'recommended',
  'priceLowToHigh',
  'priceHighToLow',
  'newestYear',
  'lowestMileage',
];

const oldestYear = 1990;
export const priceBoundsUsd = { min: 0, max: 500_000 } as const;
/** Long enough for the full title of a vehicle; the longest in stock has 67 characters. */
export const keywordMaxLength = 100;
export const pageMax = 999;
/** Vehicles per results page. */
export const RESULTS_PAGE_SIZE = 12;

/** Canonical key order. Any other key is not part of the search and is ignored. */
export const searchKeys = [
  'q',
  'make',
  'model',
  'body',
  'yearFrom',
  'yearTo',
  'priceMin',
  'priceMax',
  'fuel',
  'trans',
  'mileageMax',
  'colour',
  'steer',
  'discount',
  'source',
  'location',
  'sort',
  'browse',
  'page',
] as const;
export type SearchKey = (typeof searchKeys)[number];

export type SearchIssueKind = 'duplicateKey' | 'invalidValue' | 'outOfRange' | 'invertedRange' | 'trimmed';

export interface SearchIssue {
  readonly kind: SearchIssueKind;
  /** The query key, or `year` and `price` for a range. */
  readonly key: string;
}

export interface ParsedSearch {
  /** Null when the URL holds no usable search (the home page then shows its collections). */
  readonly search: AppliedSearch | null;
  /** What was dropped or changed; empty values are dropped without an issue. */
  readonly issues: readonly SearchIssue[];
  /** Canonical query string, without the leading `?`. */
  readonly canonical: string;
}

const isSearchKey = (key: string): key is SearchKey => (searchKeys as readonly string[]).includes(key);

function parseWholeNumber(value: string): number | null {
  return /^\d{1,9}$/.test(value) ? Number(value) : null;
}

function normaliseKeyword(raw: string): { value: string; trimmed: boolean } {
  const collapsed = cleanText(raw).replace(/\s+/g, ' ');
  return collapsed.length > keywordMaxLength
    ? { value: collapsed.slice(0, keywordMaxLength).trimEnd(), trimmed: true }
    : { value: collapsed, trimmed: false };
}

/**
 * The exact search for one vehicle. A stock ID ignores every filter and the
 * page, so they are dropped rather than shown as active while having no effect.
 * The sort order stays.
 */
export function stockIdSearch(search: AppliedSearch, stockId: StockId): AppliedSearch {
  return { ...emptySearch, keyword: stockId, sort: search.sort };
}

/**
 * The search as it is applied. A complete stock ID is always read as one. Six
 * digits need a complete list of stock IDs to name one vehicle; without it the
 * service answers them, and the results put the stock ID in the address.
 */
export function resolveSearch(search: AppliedSearch, catalogue: SearchCatalogue): AppliedSearch {
  if (search.keyword === null) return search;
  const stockId = resolveStockId(search.keyword, completeStockIds(catalogue) ?? []);
  return stockId === null ? search : stockIdSearch(search, stockId);
}

/** Newest year that can be searched: the next model year, or the newest in stock when the visitor's clock is behind. */
export function newestSearchYear(catalogue: SearchCatalogue, today: Date): number {
  return Math.max(latestVehicleYear(today), catalogue.newestYear ?? 0);
}

const campaignKey = /^(?:utm_[a-z_]+|gclid|gbraid|wbraid|fbclid|msclkid)$/;

/**
 * The advertising and newsletter parameters in a query string. They stay in the
 * address of the landing page for analytics to read, but are never part of the
 * search, never shown and never carried into the next address.
 */
export function campaignParams(params: URLSearchParams): string {
  return new URLSearchParams([...params].filter(([key]) => campaignKey.test(key))).toString();
}

export function parseSearch(
  params: URLSearchParams,
  catalogue: SearchCatalogue,
  today: Date = new Date(),
): ParsedSearch {
  const issues: SearchIssue[] = [];
  const values = new Map<SearchKey, string>();

  for (const [key, raw] of params) {
    if (!isSearchKey(key)) continue;
    if (values.has(key)) {
      issues.push({ kind: 'duplicateKey', key });
      continue;
    }
    if (cleanText(raw) !== '') values.set(key, raw);
  }

  const invalid = (key: string) => issues.push({ kind: 'invalidValue', key });

  let keyword: string | null = null;
  const q = values.get('q');
  if (q !== undefined) {
    const result = normaliseKeyword(q);
    keyword = result.value;
    if (result.trimmed) issues.push({ kind: 'trimmed', key: 'q' });
  }

  let make: string | null = null;
  const rawMake = values.get('make');
  if (rawMake !== undefined) {
    make = findMake(catalogue, rawMake)?.name ?? null;
    if (make === null) invalid('make');
  }

  let model: string | null = null;
  const rawModel = values.get('model');
  if (rawModel !== undefined) {
    model = make === null ? null : findModel(catalogue, make, rawModel);
    if (model === null) invalid('model');
  }

  let bodyType: BodyType | null = null;
  const rawBody = values.get('body');
  if (rawBody !== undefined) {
    bodyType = bodyTypeOrder.find((type) => type === rawBody) ?? null;
    if (bodyType === null) invalid('body');
  }

  const readEnd = (key: SearchKey, bounds: { min: number; max: number }): number | null => {
    const raw = values.get(key);
    if (raw === undefined) return null;
    const value = parseWholeNumber(raw);
    if (value === null) {
      invalid(key);
      return null;
    }
    if (value < bounds.min || value > bounds.max) {
      issues.push({ kind: 'outOfRange', key });
      return null;
    }
    return value;
  };

  const readRange = (
    name: 'year' | 'price',
    fromKey: SearchKey,
    toKey: SearchKey,
    bounds: { min: number; max: number },
  ): NumericRange => {
    const range = { from: readEnd(fromKey, bounds), to: readEnd(toKey, bounds) };
    if (!validateRange(range, bounds).valid) {
      issues.push({ kind: 'invertedRange', key: name });
      return { from: null, to: null };
    }
    return range;
  };

  const yearBounds = { min: oldestYear, max: newestSearchYear(catalogue, today) };
  const year = readRange('year', 'yearFrom', 'yearTo', yearBounds);
  const priceUsd = readRange('price', 'priceMin', 'priceMax', priceBoundsUsd);

  /** Comma-separated values, deduplicated and kept in option order; one notice when any is unknown. */
  const readList = <T extends string>(key: SearchKey, allowed: readonly T[]): T[] => {
    const raw = values.get(key);
    if (raw === undefined) return [];
    const parts = raw
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part !== '');
    if (parts.some((part) => !(allowed as readonly string[]).includes(part))) invalid(key);
    return allowed.filter((value) => parts.includes(value));
  };

  const fuels = readList('fuel', fuelOrder);
  const transmissions = readList('trans', transmissionOrder);
  const colours = readList('colour', colourOrder);
  const steerings = readList('steer', steeringOrder);
  const sourceCountries = readList(
    'source',
    catalogue.sourceCountries.map((option) => option.value),
  );
  const stockLocations = readList(
    'location',
    catalogue.stockLocations.map((option) => option.value),
  );

  let mileageMaxKm: number | null = null;
  const rawMileage = values.get('mileageMax');
  if (rawMileage !== undefined) {
    const value = parseWholeNumber(rawMileage);
    mileageMaxKm = mileageStepsKm.find((step) => step === value) ?? null;
    if (mileageMaxKm === null) invalid('mileageMax');
  }

  let discount: DiscountBand | null = null;
  const rawDiscount = values.get('discount');
  if (rawDiscount !== undefined) {
    discount = discountBands.find((band) => band === rawDiscount) ?? null;
    if (discount === null) invalid('discount');
  }

  let page = 1;
  const rawPage = values.get('page');
  if (rawPage !== undefined) {
    const value = parseWholeNumber(rawPage);
    if (value === null || value < 1 || value > pageMax) invalid('page');
    else page = value;
  }

  let sort: InventorySort = 'recommended';
  const rawSort = values.get('sort');
  if (rawSort !== undefined) {
    const known = inventorySorts.find((candidate) => candidate === rawSort);
    if (known === undefined) invalid('sort');
    else sort = known;
  }

  const browse = values.get('browse');
  const browseAll = browse === 'all';
  if (browse !== undefined && !browseAll) invalid('browse');

  const search = resolveSearch(
    {
      keyword,
      make,
      model,
      bodyType,
      year,
      priceUsd,
      fuels,
      transmissions,
      mileageMaxKm,
      colours,
      steerings,
      discount,
      sourceCountries,
      stockLocations,
      sort,
      page,
    },
    catalogue,
  );
  const hasFilter = hasAnyFilter(search) || sort !== 'recommended';
  const result = hasFilter || browseAll ? search : null;
  return { search: result, issues, canonical: result === null ? '' : serializeSearch(result) };
}

/** True when the search narrows the stock (sort alone does not). */
export function hasAnyFilter(search: AppliedSearch): boolean {
  return (
    search.keyword !== null ||
    search.make !== null ||
    search.model !== null ||
    search.bodyType !== null ||
    search.year.from !== null ||
    search.year.to !== null ||
    search.priceUsd.from !== null ||
    search.priceUsd.to !== null ||
    search.fuels.length > 0 ||
    search.transmissions.length > 0 ||
    search.mileageMaxKm !== null ||
    search.colours.length > 0 ||
    search.steerings.length > 0 ||
    search.discount !== null ||
    search.sourceCountries.length > 0 ||
    search.stockLocations.length > 0
  );
}

/** Canonical query string: fixed key order, defaults omitted; an empty search is "all stock". */
export function serializeSearch(search: AppliedSearch): string {
  const params = new URLSearchParams();
  const put = (key: SearchKey, value: string | number | null) => {
    if (value !== null) params.set(key, String(value));
  };
  const putList = (key: SearchKey, list: readonly string[]) => {
    if (list.length > 0) params.set(key, list.join(','));
  };
  put('q', search.keyword);
  put('make', search.make);
  put('model', search.make === null ? null : search.model);
  put('body', search.bodyType);
  put('yearFrom', search.year.from);
  put('yearTo', search.year.to);
  put('priceMin', search.priceUsd.from);
  put('priceMax', search.priceUsd.to);
  putList('fuel', search.fuels);
  putList('trans', search.transmissions);
  put('mileageMax', search.mileageMaxKm);
  putList('colour', search.colours);
  putList('steer', search.steerings);
  put('discount', search.discount);
  putList('source', search.sourceCountries);
  putList('location', search.stockLocations);
  if (search.sort !== 'recommended') put('sort', search.sort);
  if (params.size === 0) put('browse', 'all');
  if (search.page > 1) put('page', search.page);
  return params.toString();
}

export function isSameSearch(a: AppliedSearch | null, b: AppliedSearch | null): boolean {
  if (a === null || b === null) return a === b;
  return serializeSearch(a) === serializeSearch(b);
}

const openRange = (range: NumericRange) => range.from === null && range.to === null;

/** The service query for an applied search. */
export function toInventoryQuery(search: AppliedSearch): InventoryQuery {
  return {
    ...(search.keyword === null ? {} : { keyword: search.keyword }),
    ...(search.make === null ? {} : { make: search.make }),
    ...(search.model === null ? {} : { model: search.model }),
    ...(search.bodyType === null ? {} : { bodyType: search.bodyType }),
    ...(openRange(search.year) ? {} : { year: search.year }),
    ...(openRange(search.priceUsd) ? {} : { priceUsd: search.priceUsd }),
    ...(search.fuels.length === 0 ? {} : { fuels: search.fuels }),
    ...(search.transmissions.length === 0 ? {} : { transmissions: search.transmissions }),
    ...(search.colours.length === 0 ? {} : { colours: search.colours }),
    ...(search.steerings.length === 0 ? {} : { steerings: search.steerings }),
    ...(search.sourceCountries.length === 0 ? {} : { sourceCountries: search.sourceCountries }),
    ...(search.stockLocations.length === 0 ? {} : { stockLocations: search.stockLocations }),
    ...(search.mileageMaxKm === null ? {} : { mileageMaxKm: search.mileageMaxKm }),
    ...(search.discount === null ? {} : { discount: search.discount }),
    sort: search.sort,
  };
}

/** Home page href for a search; `null` clears it. */
export function searchHref(search: AppliedSearch | null): string {
  return search === null ? '/' : `/?${serializeSearch(search)}`;
}
