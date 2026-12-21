import { describe, expect, it } from 'vitest';

import { buildSearchCatalogue } from '@/domain';
import { demoVehicles } from '@/data';

import {
  emptySearch,
  isSameSearch,
  parseSearch,
  serializeSearch,
  toInventoryQuery,
  type AppliedSearch,
  type SearchIssueKind,
} from './searchCodec';

const catalogue = buildSearchCatalogue(demoVehicles);

const search = (overrides: Partial<AppliedSearch> = {}): AppliedSearch => ({ ...emptySearch, ...overrides });

interface Row {
  readonly name: string;
  readonly url: string;
  readonly canonical: string;
  readonly issues: readonly SearchIssueKind[];
  readonly search: AppliedSearch | null;
}

const rows: readonly Row[] = [
  { name: 'no parameters', url: '', canonical: '', issues: [], search: null },
  {
    name: 'all stock',
    url: 'browse=all',
    canonical: 'browse=all',
    issues: [],
    search: search(),
  },
  {
    name: 'a complete canonical search round trips',
    url: 'q=hybrid&make=Toyota&model=Sienta&body=mpv&yearFrom=2018&yearTo=2022&priceMin=5000&priceMax=20000&sort=priceLowToHigh',
    canonical:
      'q=hybrid&make=Toyota&model=Sienta&body=mpv&yearFrom=2018&yearTo=2022&priceMin=5000&priceMax=20000&sort=priceLowToHigh',
    issues: [],
    search: search({
      keyword: 'hybrid',
      make: 'Toyota',
      model: 'Sienta',
      bodyType: 'mpv',
      year: { from: 2018, to: 2022 },
      priceUsd: { from: 5000, to: 20000 },
      sort: 'priceLowToHigh',
    }),
  },
  {
    name: 'key order does not matter',
    url: 'sort=newestYear&make=Suzuki',
    canonical: 'make=Suzuki&sort=newestYear',
    issues: [],
    search: search({ make: 'Suzuki', sort: 'newestYear' }),
  },
  {
    name: 'the default sort is omitted',
    url: 'make=Honda&sort=recommended',
    canonical: 'make=Honda',
    issues: [],
    search: search({ make: 'Honda' }),
  },
  {
    name: 'a sort on its own is still a search',
    url: 'sort=lowestMileage',
    canonical: 'sort=lowestMileage',
    issues: [],
    search: search({ sort: 'lowestMileage' }),
  },
  {
    name: 'make and model use the catalogue spelling',
    url: 'make=toyota&model=SIENTA',
    canonical: 'make=Toyota&model=Sienta',
    issues: [],
    search: search({ make: 'Toyota', model: 'Sienta' }),
  },
  {
    name: 'unknown keys are dropped with a notice',
    url: 'make=Mazda&utm_source=mail&email=a%40example.com',
    canonical: 'make=Mazda',
    issues: ['unknownKey', 'unknownKey'],
    search: search({ make: 'Mazda' }),
  },
  {
    name: 'a make that is not in stock is dropped',
    url: 'make=Ferrari',
    canonical: '',
    issues: ['invalidValue'],
    search: null,
  },
  {
    name: 'a model without a make is dropped',
    url: 'model=Sienta',
    canonical: '',
    issues: ['invalidValue'],
    search: null,
  },
  {
    name: 'a model of another make is dropped',
    url: 'make=Honda&model=Sienta',
    canonical: 'make=Honda',
    issues: ['invalidValue'],
    search: search({ make: 'Honda' }),
  },
  {
    name: 'an unknown body type is dropped',
    url: 'body=spaceship',
    canonical: '',
    issues: ['invalidValue'],
    search: null,
  },
  {
    name: 'an inverted year range drops both ends',
    url: 'yearFrom=2024&yearTo=2018&make=Toyota',
    canonical: 'make=Toyota',
    issues: ['invertedRange'],
    search: search({ make: 'Toyota' }),
  },
  {
    name: 'an inverted price range drops both ends',
    url: 'priceMin=30000&priceMax=10000',
    canonical: '',
    issues: ['invertedRange'],
    search: null,
  },
  {
    name: 'a year outside the bounds drops that end only',
    url: 'yearFrom=1950&yearTo=2020',
    canonical: 'yearTo=2020',
    issues: ['outOfRange'],
    search: search({ year: { from: null, to: 2020 } }),
  },
  {
    name: 'a price above the maximum drops that end',
    url: 'priceMax=9999999',
    canonical: '',
    issues: ['outOfRange'],
    search: null,
  },
  {
    name: 'a value that is not a whole number is dropped',
    url: 'priceMin=abc&yearTo=2019.5',
    canonical: '',
    issues: ['invalidValue', 'invalidValue'],
    search: null,
  },
  {
    name: 'an unknown sort is dropped',
    url: 'make=Lexus&sort=cheapest',
    canonical: 'make=Lexus',
    issues: ['invalidValue'],
    search: search({ make: 'Lexus' }),
  },
  {
    name: 'a repeated key keeps the first value',
    url: 'make=Nissan&make=Honda',
    canonical: 'make=Nissan',
    issues: ['duplicateKey'],
    search: search({ make: 'Nissan' }),
  },
  {
    name: 'browse is redundant next to a filter and is dropped silently',
    url: 'browse=all&make=Suzuki',
    canonical: 'make=Suzuki',
    issues: [],
    search: search({ make: 'Suzuki' }),
  },
  {
    name: 'an unknown browse value is dropped',
    url: 'browse=everything',
    canonical: '',
    issues: ['invalidValue'],
    search: null,
  },
  {
    name: 'empty values are dropped silently',
    url: 'q=&make=&yearFrom=',
    canonical: '',
    issues: [],
    search: null,
  },
  {
    name: 'a typed stock ID becomes canonical',
    url: 'q=stk%20165047',
    canonical: 'q=STK165047',
    issues: [],
    search: search({ keyword: 'STK165047' }),
  },
  {
    name: 'keyword whitespace is collapsed',
    url: 'q=%20%20land%20%20%20cruiser%20',
    canonical: 'q=land+cruiser',
    issues: [],
    search: search({ keyword: 'land cruiser' }),
  },
  {
    name: 'a long keyword is cut to 60 characters with a notice',
    url: `q=${'a'.repeat(80)}`,
    canonical: `q=${'a'.repeat(60)}`,
    issues: ['trimmed'],
    search: search({ keyword: 'a'.repeat(60) }),
  },
];

describe('parseSearch', () => {
  it.each(rows)('$name', ({ url, canonical, issues, search: expected }) => {
    const result = parseSearch(new URLSearchParams(url), catalogue);
    expect(result.search).toEqual(expected);
    expect(result.canonical).toBe(canonical);
    expect(result.issues.map((issue) => issue.kind)).toEqual(issues);
  });

  it('names the key of each issue so the notice can be specific', () => {
    const { issues } = parseSearch(new URLSearchParams('yearFrom=2024&yearTo=2018&utm=x'), catalogue);
    expect(issues).toEqual([
      { kind: 'unknownKey', key: 'utm' },
      { kind: 'invertedRange', key: 'year' },
    ]);
  });
});

describe('serializeSearch', () => {
  it('is the inverse of parseSearch for every canonical row', () => {
    for (const row of rows) {
      if (row.search === null) continue;
      expect(serializeSearch(row.search)).toBe(row.canonical);
    }
  });

  it('serialises an empty search as all stock', () => {
    expect(serializeSearch(emptySearch)).toBe('browse=all');
  });
});

describe('toInventoryQuery', () => {
  it('maps the applied search to the service query, leaving out empty filters', () => {
    expect(
      toInventoryQuery(search({ make: 'Toyota', year: { from: 2018, to: null }, sort: 'newestYear' })),
    ).toEqual({ make: 'Toyota', year: { from: 2018, to: null }, sort: 'newestYear' });
    expect(toInventoryQuery(emptySearch)).toEqual({ sort: 'recommended' });
  });
});

describe('isSameSearch', () => {
  it('compares by canonical form', () => {
    expect(isSameSearch(search({ make: 'Toyota' }), search({ make: 'Toyota' }))).toBe(true);
    expect(isSameSearch(search({ make: 'Toyota' }), search({ make: 'Honda' }))).toBe(false);
    expect(isSameSearch(null, null)).toBe(true);
    expect(isSameSearch(null, emptySearch)).toBe(false);
  });
});
