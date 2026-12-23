import { describe, expect, it } from 'vitest';

import { buildSearchCatalogue, vehicleTitle } from '@/domain';
import { demoVehicles } from '@/data';

import {
  campaignParams,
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
  {
    name: 'every secondary filter round trips in canonical order',
    url: 'location=JP&source=JP&discount=upTo5&steer=right&colour=white,black&mileageMax=50000&trans=automatic&fuel=hybrid,diesel&page=2',
    canonical:
      'fuel=diesel%2Chybrid&trans=automatic&mileageMax=50000&colour=white%2Cblack&steer=right&discount=upTo5&source=JP&location=JP&page=2',
    issues: [],
    search: search({
      fuels: ['diesel', 'hybrid'],
      transmissions: ['automatic'],
      mileageMaxKm: 50000,
      colours: ['white', 'black'],
      steerings: ['right'],
      discount: 'upTo5',
      sourceCountries: ['JP'],
      stockLocations: ['JP'],
      page: 2,
    }),
  },
  {
    name: 'list values are deduplicated and unknown ones dropped with one notice',
    url: 'fuel=hybrid,hybrid,rocket',
    canonical: 'fuel=hybrid',
    issues: ['invalidValue'],
    search: search({ fuels: ['hybrid'] }),
  },
  {
    name: 'a country that is not in stock is dropped',
    url: 'source=FR&location=TH',
    canonical: 'location=TH',
    issues: ['invalidValue'],
    search: search({ stockLocations: ['TH'] }),
  },
  {
    name: 'a mileage limit that is not one of the steps is dropped',
    url: 'mileageMax=15000&make=Honda',
    canonical: 'make=Honda',
    issues: ['invalidValue'],
    search: search({ make: 'Honda' }),
  },
  {
    name: 'an unknown discount band is dropped',
    url: 'discount=half',
    canonical: '',
    issues: ['invalidValue'],
    search: null,
  },
  {
    name: 'page 1 is the default and omitted',
    url: 'make=Mazda&page=1',
    canonical: 'make=Mazda',
    issues: [],
    search: search({ make: 'Mazda' }),
  },
  {
    name: 'a page that is not a positive whole number is dropped',
    url: 'browse=all&page=0',
    canonical: 'browse=all',
    issues: ['invalidValue'],
    search: search(),
  },
  {
    name: 'a page alone keeps browsing all stock',
    url: 'page=2&browse=all',
    canonical: 'browse=all&page=2',
    issues: [],
    search: search({ page: 2 }),
  },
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
    name: 'keys that are not part of the search are ignored, because nothing in the search was wrong',
    url: 'make=Mazda&utm_source=mail&gclid=1&fbclid=2&email=a%40example.com',
    canonical: 'make=Mazda',
    issues: [],
    search: search({ make: 'Mazda' }),
  },
  {
    name: 'only ignored keys is no search at all',
    url: 'utm_source=mail',
    canonical: '',
    issues: [],
    search: null,
  },
  {
    name: 'an ignored key does not hide a wrong search value',
    url: 'utm_source=mail&make=Ferrari',
    canonical: '',
    issues: ['invalidValue'],
    search: null,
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
    name: 'the six digits of one known stock ID become that stock ID',
    url: 'q=165047',
    canonical: 'q=STK165047',
    issues: [],
    search: search({ keyword: 'STK165047' }),
  },
  {
    name: 'a stock ID drops the filters it ignores and the page, and keeps the sort',
    url: 'q=STK165047&make=Honda&yearFrom=2020&fuel=hybrid&location=GB&sort=newestYear&page=2',
    canonical: 'q=STK165047&sort=newestYear',
    issues: [],
    search: search({ keyword: 'STK165047', sort: 'newestYear' }),
  },
  {
    name: 'a stock ID that is not in stock drops the filters too',
    url: 'q=CCD-999999&make=Honda',
    canonical: 'q=CCD-999999',
    issues: [],
    search: search({ keyword: 'CCD-999999' }),
  },
  {
    name: 'a wrong value beside a stock ID is still reported',
    url: 'q=STK165047&make=Ferrari',
    canonical: 'q=STK165047',
    issues: ['invalidValue'],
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
    name: 'a long keyword is cut to 100 characters with a notice',
    url: `q=${'a'.repeat(120)}`,
    canonical: `q=${'a'.repeat(100)}`,
    issues: ['trimmed'],
    search: search({ keyword: 'a'.repeat(100) }),
  },
  {
    name: 'direction controls are removed from a keyword',
    url: 'q=%E2%80%AEland%20cruiser%E2%81%A9',
    canonical: 'q=land+cruiser',
    issues: [],
    search: search({ keyword: 'land cruiser' }),
  },
  {
    name: 'a keyword that holds only hidden characters is not a search',
    url: 'q=%E2%80%AE',
    canonical: '',
    issues: [],
    search: null,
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
    const { issues } = parseSearch(new URLSearchParams('make=Ferrari&yearFrom=2024&yearTo=2018'), catalogue);
    expect(issues).toEqual([
      { kind: 'invalidValue', key: 'make' },
      { kind: 'invertedRange', key: 'year' },
    ]);
  });

  it('keeps the full title of every vehicle in stock', () => {
    for (const vehicle of demoVehicles) {
      const title = vehicleTitle(vehicle);
      const result = parseSearch(new URLSearchParams({ q: title }), catalogue);
      expect(result.search?.keyword).toBe(title);
      expect(result.issues).toEqual([]);
    }
  });

  it('accepts years up to the next model year of the calendar', () => {
    const yearTo = (year: number, today: string) =>
      parseSearch(new URLSearchParams({ yearTo: String(year) }), catalogue, new Date(today)).search?.year.to;
    expect(yearTo(2027, '2026-06-15T12:00:00Z')).toBe(2027);
    // A clock set in the past never hides a year that is in stock.
    expect(yearTo(2024, '2020-05-01T12:00:00Z')).toBe(2024);
    expect(yearTo(2028, '2026-06-15T12:00:00Z')).toBeUndefined();
    expect(yearTo(2032, '2031-06-15T12:00:00Z')).toBe(2032);
  });
});

describe('campaignParams', () => {
  it.each([
    ['utm_source=mail&utm_campaign=spring%20sale&make=Honda', 'utm_source=mail&utm_campaign=spring+sale'],
    ['gclid=1&gbraid=2&wbraid=3&fbclid=4&msclkid=5', 'gclid=1&gbraid=2&wbraid=3&fbclid=4&msclkid=5'],
    ['email=a%40example.com&debug=1&xutm_source=mail', ''],
    ['', ''],
  ])('keeps only known campaign keys of %j', (url, expected) => {
    expect(campaignParams(new URLSearchParams(url))).toBe(expected);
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

describe('page handling', () => {
  it('leaves the page out of the service filters (the results hook adds paging)', () => {
    expect(toInventoryQuery(search({ make: 'Toyota', page: 3 }))).toEqual({
      make: 'Toyota',
      sort: 'recommended',
    });
  });

  it('maps secondary filters to the service query', () => {
    expect(
      toInventoryQuery(
        search({ fuels: ['hybrid'], steerings: ['left'], mileageMaxKm: 20000, discount: 'any' }),
      ),
    ).toEqual({
      fuels: ['hybrid'],
      steerings: ['left'],
      mileageMaxKm: 20000,
      discount: 'any',
      sort: 'recommended',
    });
  });

  it('treats the page as part of the canonical search', () => {
    expect(isSameSearch(search({ page: 2 }), search())).toBe(false);
  });
});

describe('a catalogue without a complete list of stock IDs', () => {
  const withoutList = { ...catalogue, stockIds: undefined };
  const partial = { ...catalogue, stockIds: catalogue.stockIds?.slice(0, 1) };

  it.each([
    ['no list', withoutList],
    ['a list of some IDs only', partial],
  ])('leaves six digits to the service: %s', (_name, known) => {
    const parsed = parseSearch(new URLSearchParams('q=165047&make=Suzuki'), known);
    expect(parsed.canonical).toBe('q=165047&make=Suzuki');
    expect(parsed.issues).toEqual([]);
    expect(parsed.search).toEqual(search({ keyword: '165047', make: 'Suzuki' }));
  });

  it('still reads a complete stock ID as an exact search', () => {
    const parsed = parseSearch(new URLSearchParams('q=stk%20165047&make=Suzuki'), withoutList);
    expect(parsed.canonical).toBe('q=STK165047');
  });
});
