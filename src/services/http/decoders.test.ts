import { describe, expect, it } from 'vitest';

import {
  decodeBatch,
  decodeCollection,
  decodeConfirmation,
  decodeReferenceData,
  decodeSearchResult,
  decodeVehicle,
} from './decoders';

const vehicle = {
  stockId: 'STK165047',
  make: 'Suzuki',
  model: 'Swift',
  variant: 'Hybrid MZ',
  year: 2024,
  bodyType: 'hatchback',
  fuel: 'hybrid',
  transmission: 'cvt',
  mileageKm: 12400,
  engineCc: 1197,
  price: { kind: 'known', amountUsd: 14900 },
  availability: 'inStock',
  isNewArrival: true,
  stockLocationCountryCode: 'JP',
  sourceCountryCode: 'JP',
  colour: 'silver',
  steering: 'right',
  image: {
    url: '/api/v1/media/suzuki-swift-800.webp',
    width: 800,
    height: 600,
    isActualVehicle: false,
    alternatives: [
      { url: '/api/v1/media/suzuki-swift-400.avif', width: 400, mediaType: 'image/avif' },
      { url: '/api/v1/media/suzuki-swift-800.avif', width: 800, mediaType: 'image/avif' },
      { url: '/api/v1/media/suzuki-swift-400.webp', width: 400, mediaType: 'image/webp' },
    ],
  },
};

const without = (key: string) => Object.fromEntries(Object.entries(vehicle).filter(([name]) => name !== key));

describe('decodeVehicle', () => {
  it('reads every field, and groups the pictures by format', () => {
    const { image, ...facts } = vehicle;
    expect(decodeVehicle(vehicle)).toEqual({
      ...facts,
      image: {
        src: image.url,
        width: 800,
        height: 600,
        isActualVehicle: false,
        sources: [
          {
            type: 'image/avif',
            srcSet: '/api/v1/media/suzuki-swift-400.avif 400w, /api/v1/media/suzuki-swift-800.avif 800w',
          },
          { type: 'image/webp', srcSet: '/api/v1/media/suzuki-swift-400.webp 400w' },
        ],
      },
    });
  });

  it('ignores fields that it does not know', () => {
    expect(decodeVehicle({ ...vehicle, internalCost: 9000 })).not.toHaveProperty('internalCost');
  });

  it.each([
    ['colour', 'chameleon'],
    ['steering', 'middle'],
    ['engineCc', -1],
    ['sourceCountryCode', 'Japan'],
    ['variant', 7],
    ['image', 'swift.webp'],
  ])('leaves out an optional %s that it cannot read and keeps the vehicle', (key, value) => {
    const decoded = decodeVehicle({ ...vehicle, [key]: value });
    expect(decoded.stockId).toBe('STK165047');
    expect(decoded[key as 'colour']).toBeUndefined();
  });

  it.each([
    ['stockId', 'swift'],
    ['stockId', 'javascript:1'],
    ['make', ''],
    ['make', 'x'.repeat(61)],
    ['year', '2024'],
    ['year', 1800],
    ['bodyType', 'boat'],
    ['fuel', 'steam'],
    ['transmission', 'psychic'],
    ['mileageKm', -5],
    ['mileageKm', 10.5],
    ['availability', 'maybe'],
    ['isNewArrival', 'yes'],
    ['stockLocationCountryCode', 'jp'],
    ['price', { kind: 'known', amountUsd: 0 }],
    ['price', { kind: 'known', amountUsd: '14900' }],
    ['price', { kind: 'known' }],
    ['price', { kind: 'free' }],
    ['price', { kind: 'discounted', amountUsd: 100, previousUsd: 100 }],
    ['price', { kind: 'discounted', amountUsd: 100, previousUsd: 150.5 }],
    ['price', 14900],
  ])('refuses a vehicle with %s = %j', (key, value) => {
    expect(() => decodeVehicle({ ...vehicle, [key]: value })).toThrow();
  });

  it.each(['stockId', 'make', 'model', 'year', 'bodyType', 'fuel', 'transmission', 'mileageKm', 'price'])(
    'refuses a vehicle without %s',
    (key) => {
      expect(() => decodeVehicle(without(key))).toThrow(key);
    },
  );

  it.each([
    [{ kind: 'onRequest' }],
    [{ kind: 'unknown' }],
    [{ kind: 'discounted', amountUsd: 100, previousUsd: 150 }],
  ])('reads the price %j', (price) => {
    expect(decodeVehicle({ ...vehicle, price }).price).toEqual(price);
  });

  it('removes characters that can change the order of the text', () => {
    expect(decodeVehicle({ ...vehicle, model: 'Sw\u202Eift\u0000' }).model).toBe('Swift');
  });
});

describe('the address of a picture', () => {
  const withUrl = (url: unknown) => decodeVehicle({ ...vehicle, image: { ...vehicle.image, url } }).image;

  it.each(['https://media.example.com/swift.webp', '/api/v1/media/swift.webp'])('may be %s', (url) => {
    expect(withUrl(url)?.src).toBe(url);
  });

  it.each([
    'javascript:alert(1)',
    ' javascript:alert(1)',
    'data:image/svg+xml,<svg/>',
    'http://media.example.com/swift.webp',
    '//media.example.com/swift.webp',
    '/\\media.example.com/swift.webp',
    'https:media.example.com',
    'https:///swift.webp',
    '/swift.webp 2x, https://other.example.com/x.webp',
    'swift.webp',
    `/${'a'.repeat(2048)}`,
    '',
    null,
  ])('is refused as %j, and the vehicle stays without a picture', (url) => {
    expect(withUrl(url)).toBeUndefined();
  });

  it('is also checked in every alternative', () => {
    const alternatives = [
      { url: 'http://media.example.com/a.avif', width: 400, mediaType: 'image/avif' },
      { url: '/b.svg', width: 400, mediaType: 'image/svg+xml' },
      { url: '/c.webp', width: 0, mediaType: 'image/webp' },
    ];
    const { image } = decodeVehicle({ ...vehicle, image: { ...vehicle.image, alternatives } });
    expect(image?.src).toBe(vehicle.image.url);
    expect(image?.sources).toBeUndefined();
  });

  it.each([
    [true, true],
    [false, false],
    [undefined, false],
    ['true', false],
  ])('with isActualVehicle %j means %s: in doubt it is not the vehicle', (sent, expected) => {
    const { image } = decodeVehicle({ ...vehicle, image: { ...vehicle.image, isActualVehicle: sent } });
    expect(image?.isActualVehicle).toBe(expected);
  });
});

const unreadable = { ...vehicle, stockId: 'CCD-104233', fuel: 'steam' };

describe('lists of vehicles', () => {
  const page = { items: [vehicle], total: 1, page: 1, pageCount: 1, matchedStockId: 'STK165047' };

  it('reads a page of results', () => {
    expect(decodeSearchResult(page)).toMatchObject({
      total: 1,
      page: 1,
      pageCount: 1,
      matchedStockId: 'STK165047',
    });
    expect(decodeSearchResult({ ...page, items: [], total: 0, matchedStockId: null }).items).toEqual([]);
  });

  it('leaves out a vehicle it cannot read, and one that is repeated', () => {
    const { items, total } = decodeSearchResult({ ...page, items: [unreadable, vehicle, vehicle], total: 3 });
    expect(items.map((item) => item.stockId)).toEqual(['STK165047']);
    expect(total).toBe(3);
  });

  it('refuses a list in which it can read nothing, because an empty list would say that nothing matches', () => {
    expect(() => decodeSearchResult({ ...page, items: [unreadable] })).toThrow();
    expect(() => decodeCollection({ items: [unreadable] })).toThrow();
  });

  it.each([
    { items: 'none' },
    { total: -1 },
    { total: undefined },
    { page: 0 },
    { page: 2, pageCount: 1 },
    { pageCount: 0 },
    { matchedStockId: 'swift' },
    { matchedStockId: undefined },
  ])('refuses a page with %j', (wrong) => {
    expect(() => decodeSearchResult({ ...page, ...wrong })).toThrow();
  });

  it('reads a collection in order', () => {
    const second = { ...vehicle, stockId: 'CCD-104501' };
    expect(decodeCollection({ items: [second, vehicle] }).map((item) => item.stockId)).toEqual([
      'CCD-104501',
      'STK165047',
    ]);
  });

  it('reads a batch, also when no vehicle in it can be read', () => {
    expect(decodeBatch({ items: [unreadable], missing: ['CCD-999999', 'nonsense'] })).toEqual({
      vehicles: [],
      missing: ['CCD-999999'],
    });
    expect(() => decodeBatch({ items: [] })).toThrow('missing');
  });
});

describe('decodeReferenceData', () => {
  const data = {
    isTestSystem: true,
    catalogue: {
      total: 1,
      newestYear: 2024,
      makes: [{ name: 'Suzuki', count: 1, models: [{ name: 'Swift', count: 1 }] }],
      bodyTypes: [{ value: 'hatchback', count: 1 }],
      fuels: [{ value: 'hybrid', count: 1 }],
      transmissions: [{ value: 'cvt', count: 1 }],
      colours: [{ value: 'silver', count: 1 }],
      steerings: [{ value: 'right', count: 1 }],
      sourceCountries: [{ value: 'JP', count: 1 }],
      stockLocations: [{ value: 'JP', count: 1 }],
      discounts: [{ value: 'any', count: 1 }],
      priceBands: [
        { minUsd: null, maxUsd: 20000, count: 1 },
        { minUsd: 20000, maxUsd: null, count: 0 },
      ],
      stockIds: ['STK165047'],
    },
    currencies: [
      { code: 'USD', ratePerUsd: 1, roundingStep: 100, asOf: '2026-01-01T00:00:00Z' },
      { code: 'JPY', ratePerUsd: 150, roundingStep: 10000, asOf: '2026-01-01T00:00:00Z' },
    ],
    destinations: {
      countries: ['LK', 'KE'],
      ports: [{ id: 'LKHBA', countryCode: 'LK', name: 'Hambantota' }],
    },
  };
  const withCatalogue = (more: object) => ({ ...data, catalogue: { ...data.catalogue, ...more } });

  it('gives the domain what it needs', () => {
    const { catalogue, ...rest } = decodeReferenceData(data);
    expect(rest).toEqual({
      requestMode: 'testSystem',
      currencies: [
        { code: 'USD', ratePerUsd: 1, roundingStep: 100 },
        { code: 'JPY', ratePerUsd: 150, roundingStep: 10000 },
      ],
      countryCodes: ['LK', 'KE'],
      ports: [{ id: 'LKHBA', countryCode: 'LK', name: 'Hambantota' }],
    });
    expect(catalogue).toEqual({
      ...data.catalogue,
      bodyTypes: [{ bodyType: 'hatchback', count: 1 }],
    });
  });

  it('is live only when the service says that it is not a test system', () => {
    expect(decodeReferenceData({ ...data, isTestSystem: false }).requestMode).toBe('live');
    for (const isTestSystem of [undefined, null, 'false', 0])
      expect(() => decodeReferenceData({ ...data, isTestSystem })).toThrow('isTestSystem');
  });

  it('may have no list of stock IDs, and never calls a list complete that it could not read', () => {
    expect(decodeReferenceData(withCatalogue({ stockIds: undefined })).catalogue).not.toHaveProperty(
      'stockIds',
    );
    const { catalogue } = decodeReferenceData(withCatalogue({ total: 2, stockIds: ['STK165047', 'x'] }));
    expect(catalogue.stockIds).toEqual(['STK165047']);
  });

  it('leaves out an option it has no word for', () => {
    const fuels = [{ value: 'steam', count: 3 }, ...data.catalogue.fuels];
    expect(decodeReferenceData(withCatalogue({ fuels })).catalogue.fuels).toEqual(data.catalogue.fuels);
  });

  it('leaves out a price band without exactly one limit', () => {
    const priceBands = [
      { minUsd: null, maxUsd: null, count: 1 },
      { minUsd: 1, maxUsd: 2, count: 1 },
      { minUsd: 20000, maxUsd: null, count: 0 },
    ];
    expect(decodeReferenceData(withCatalogue({ priceBands })).catalogue.priceBands).toEqual([
      { minUsd: 20000, maxUsd: null, count: 0 },
    ]);
  });

  it.each([0, -1, 'x', null])('leaves out a currency with the rate %j', (ratePerUsd) => {
    const currencies = [data.currencies[0], { ...data.currencies[1], ratePerUsd }];
    expect(decodeReferenceData({ ...data, currencies }).currencies.map((currency) => currency.code)).toEqual([
      'USD',
    ]);
  });

  it.each([
    ['countries', { ...data, destinations: { ...data.destinations, countries: ['lk'] } }],
    ['ports', { ...data, destinations: { ...data.destinations, ports: [{ id: 'hambantota' }] } }],
    ['makes', withCatalogue({ makes: [{ name: 7 }] })],
  ])('refuses %s in which it can read nothing, because no form could be completed', (field, value) => {
    expect(() => decodeReferenceData(value)).toThrow(field);
  });

  it('refuses currencies without US dollars at the rate 1, because every price is in US dollars', () => {
    expect(() => decodeReferenceData({ ...data, currencies: [data.currencies[1]] })).toThrow('USD');
    const wrong = [{ ...data.currencies[0], ratePerUsd: 2 }];
    expect(() => decodeReferenceData({ ...data, currencies: wrong })).toThrow('USD');
  });

  it('leaves out a port of a country that is not offered, and keeps one name for each code', () => {
    const [hambantota] = data.destinations.ports;
    const ports = [hambantota, hambantota, { id: 'JPTYO', countryCode: 'JP', name: 'Tokyo' }];
    expect(
      decodeReferenceData({ ...data, destinations: { countries: ['LK', 'LK', 'x'], ports } }),
    ).toMatchObject({ countryCodes: ['LK'], ports: [hambantota] });
  });

  it.each(['catalogue', 'currencies', 'destinations'])('refuses an answer without %s', (key) => {
    expect(() => decodeReferenceData({ ...data, [key]: undefined })).toThrow(key);
  });
});

describe('decodeConfirmation', () => {
  it('reads the reference and whether somebody will act on it', () => {
    const confirmation = { reference: 'DEMO-Q-7K2M9X', isSimulated: true };
    expect(decodeConfirmation({ ...confirmation, internalId: 4 })).toEqual(confirmation);
  });

  it.each([
    { reference: 'DEMO-Q-7K2M9X' },
    { reference: 'DEMO-Q-7K2M9X', isSimulated: 'false' },
    { reference: '1', isSimulated: false },
    { reference: 'x'.repeat(41), isSimulated: false },
    { isSimulated: false },
    null,
    [],
  ])('refuses %j, so the page never confirms what it cannot read', (value) => {
    expect(() => decodeConfirmation(value)).toThrow();
  });
});
