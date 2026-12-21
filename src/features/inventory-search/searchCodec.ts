import {
  bodyTypeOrder,
  findMake,
  findModel,
  parseStockId,
  validateRange,
  type BodyType,
  type NumericRange,
  type SearchCatalogue,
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
  readonly sort: InventorySort;
}

export const emptySearch: AppliedSearch = {
  keyword: null,
  make: null,
  model: null,
  bodyType: null,
  year: { from: null, to: null },
  priceUsd: { from: null, to: null },
  sort: 'recommended',
};

export const inventorySorts: readonly InventorySort[] = [
  'recommended',
  'priceLowToHigh',
  'priceHighToLow',
  'newestYear',
  'lowestMileage',
];

export const yearBounds = { min: 1990, max: 2030 } as const;
export const priceBoundsUsd = { min: 0, max: 500_000 } as const;
export const keywordMaxLength = 60;

/** Canonical key order. Anything else in the query string is dropped. */
export const searchKeys = [
  'q',
  'make',
  'model',
  'body',
  'yearFrom',
  'yearTo',
  'priceMin',
  'priceMax',
  'sort',
  'browse',
] as const;
export type SearchKey = (typeof searchKeys)[number];

export type SearchIssueKind =
  'unknownKey' | 'duplicateKey' | 'invalidValue' | 'outOfRange' | 'invertedRange' | 'trimmed';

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
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  const stockId = parseStockId(collapsed);
  if (stockId !== null) return { value: stockId, trimmed: false };
  return collapsed.length > keywordMaxLength
    ? { value: collapsed.slice(0, keywordMaxLength).trimEnd(), trimmed: true }
    : { value: collapsed, trimmed: false };
}

export function parseSearch(params: URLSearchParams, catalogue: SearchCatalogue): ParsedSearch {
  const issues: SearchIssue[] = [];
  const values = new Map<SearchKey, string>();

  for (const [key, raw] of params) {
    if (!isSearchKey(key)) {
      issues.push({ kind: 'unknownKey', key });
      continue;
    }
    if (values.has(key)) {
      issues.push({ kind: 'duplicateKey', key });
      continue;
    }
    if (raw.trim() !== '') values.set(key, raw);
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

  const year = readRange('year', 'yearFrom', 'yearTo', yearBounds);
  const priceUsd = readRange('price', 'priceMin', 'priceMax', priceBoundsUsd);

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

  const search: AppliedSearch = { keyword, make, model, bodyType, year, priceUsd, sort };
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
    search.priceUsd.to !== null
  );
}

/** Canonical query string: fixed key order, defaults omitted; an empty search is "all stock". */
export function serializeSearch(search: AppliedSearch): string {
  const params = new URLSearchParams();
  const put = (key: SearchKey, value: string | number | null) => {
    if (value !== null) params.set(key, String(value));
  };
  put('q', search.keyword);
  put('make', search.make);
  put('model', search.make === null ? null : search.model);
  put('body', search.bodyType);
  put('yearFrom', search.year.from);
  put('yearTo', search.year.to);
  put('priceMin', search.priceUsd.from);
  put('priceMax', search.priceUsd.to);
  if (search.sort !== 'recommended') put('sort', search.sort);
  if (params.size === 0) put('browse', 'all');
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
    sort: search.sort,
  };
}

/** Home page href for a search; `null` clears it. */
export function searchHref(search: AppliedSearch | null): string {
  return search === null ? '/' : `/?${serializeSearch(search)}`;
}
