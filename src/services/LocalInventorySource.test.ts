import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { StockId } from '@/domain';
import { describeInventorySourceContract } from '@/test/inventorySourceContract';

import { InventoryError } from './InventorySource';
import { LocalInventorySource } from './LocalInventorySource';

describeInventorySourceContract('LocalInventorySource', () => new LocalInventorySource());

describe('LocalInventorySource search', () => {
  const source = new LocalInventorySource();

  it('matches make and model words in any order and case', async () => {
    const result = await source.search({ keyword: 'sienta toyota' });
    expect(result.items.map((vehicle) => vehicle.stockId)).toEqual(['CCD-104501', 'CCD-104502']);
  });

  it('does not match part of a year', async () => {
    // "20" is in the variant "20Xi", and in no other make, model or variant.
    const result = await source.search({ keyword: '20' });
    expect(result.items.map((vehicle) => vehicle.stockId)).toEqual(['CCD-104312']);
  });

  it('does not pick a vehicle when two stock IDs share the six digits', async () => {
    const [first, second] = (await source.search({})).items;
    const twins = [
      { ...first!, stockId: 'STK200001' as StockId },
      { ...second!, stockId: 'CCD-200001' as StockId },
    ];
    const result = await new LocalInventorySource({ vehicles: twins }).search({ keyword: '200001' });
    expect(result).toMatchObject({ total: 0, matchedStockId: null });
  });

  it.each([
    [{ make: 'Suzuki' }, ['STK165047', 'CCD-104806']],
    [{ bodyType: 'pickup' as const }, ['CCD-104801']],
    [{ make: 'Toyota', model: 'Sienta' }, ['CCD-104501', 'CCD-104502']],
    [{ model: 'Swift' }, ['STK165047']],
    [
      { year: { from: 2023, to: null } },
      ['STK165047', 'CCD-104420', 'CCD-104610', 'CCD-104804', 'CCD-104805'],
    ],
  ])('filters by %o', async (query, expected) => {
    const result = await source.search(query);
    expect(result.items.map((vehicle) => vehicle.stockId)).toEqual(expected);
  });

  it('excludes vehicles without a public price from a price filter', async () => {
    const result = await source.search({ priceUsd: { from: null, to: 13000 } });
    expect(result.items.map((vehicle) => vehicle.stockId)).toEqual([
      'CCD-104234',
      'CCD-104502',
      'CCD-104700',
    ]);
  });

  it('sorts by price with on-request vehicles last', async () => {
    const result = await source.search({ make: 'Toyota', sort: 'priceLowToHigh' });
    const ids = result.items.map((vehicle) => vehicle.stockId);
    expect(ids.at(-1)).toBe('CCD-104803');
    expect(ids.slice(0, 2)).toEqual(['CCD-104234', 'CCD-104502']);
  });

  it.each([
    ['priceHighToLow', 'CCD-104802'],
    ['newestYear', 'STK165047'],
    ['lowestMileage', 'CCD-104805'],
  ] as const)('sorts by %s', async (sort, first) => {
    const result = await source.search({ sort });
    expect(result.items[0]?.stockId).toBe(first);
  });
});

describe('LocalInventorySource simulation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('waits exactly the configured latency', async () => {
    const source = new LocalInventorySource({ simulation: { latencyMs: 400 } });
    let settled = false;
    const request = source.listCollection('premium').then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(399);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await request;
    expect(settled).toBe(true);
  });

  it('fails the configured number of calls, then succeeds (deterministic retry)', async () => {
    const source = new LocalInventorySource({ simulation: { failures: 1 } });
    await expect(source.listCollection('premium')).rejects.toMatchObject({ code: 'unavailable' });
    await expect(source.listCollection('premium')).resolves.toHaveLength(4);
  });

  it('can fail only selected operations', async () => {
    const source = new LocalInventorySource({
      simulation: { failures: Infinity, failOperations: ['search'] },
    });
    await expect(source.search({})).rejects.toBeInstanceOf(InventoryError);
    await expect(source.listCollection('premium')).resolves.toHaveLength(4);
  });

  it('aborts during the latency and never resolves late', async () => {
    const source = new LocalInventorySource({ simulation: { latencyMs: 1000 } });
    const controller = new AbortController();
    const request = source.search({}, controller.signal);
    const assertion = expect(request).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(200);
    controller.abort();
    await assertion;
  });

  it('simulates an empty collection', async () => {
    const source = new LocalInventorySource({ emptyCollections: ['premium'] });
    await expect(source.listCollection('premium')).resolves.toEqual([]);
  });
});

describe('LocalInventorySource with custom fixtures', () => {
  it('accepts injected vehicles and collections', async () => {
    const source = new LocalInventorySource({
      vehicles: [],
      collections: { latestArrivals: [], premium: [], recommended: [] },
    });
    await expect(source.search({})).resolves.toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
      matchedStockId: null,
    });
    await expect(source.getByStockId('STK165047' as StockId)).resolves.toBeNull();
  });
});

describe('LocalInventorySource secondary filters', () => {
  const source = new LocalInventorySource();
  const ids = async (query: Parameters<LocalInventorySource['search']>[0]) =>
    (await source.search(query)).items.map((vehicle) => vehicle.stockId);

  it('matches any of the chosen values within one filter', async () => {
    expect(await ids({ fuels: ['diesel', 'electric'] })).toEqual([
      'CCD-104233',
      'CCD-104700',
      'CCD-104801',
      'CCD-104804',
    ]);
  });

  it('combines different filters with AND', async () => {
    expect(await ids({ fuels: ['hybrid'], transmissions: ['automatic'] })).toEqual(['CCD-104311']);
  });

  it.each([
    [{ colours: ['grey' as const] }, ['CCD-104610', 'CCD-104806']],
    [{ steerings: ['left' as const] }, ['CCD-104233']],
    [{ sourceCountries: ['GB'] }, ['CCD-104802', 'CCD-104804']],
    [{ stockLocations: ['TH', 'AE'] }, ['CCD-104233', 'CCD-104801']],
    [{ mileageMaxKm: 10000 }, ['CCD-104610', 'CCD-104805']],
  ])('filters by %o', async (query, expected) => {
    expect(await ids(query)).toEqual(expected);
  });

  it('finds reduced prices by discount band and never counts a price on request', async () => {
    expect(await ids({ discount: 'any' })).toEqual(['CCD-104233', 'CCD-104804', 'CCD-104806']);
    expect(await ids({ discount: 'upTo5' })).toEqual(['CCD-104233', 'CCD-104804']);
    expect(await ids({ discount: 'fiveTo10' })).toEqual(['CCD-104806']);
    expect(await ids({ discount: 'over10' })).toEqual([]);
  });
});

describe('LocalInventorySource pages', () => {
  const source = new LocalInventorySource();

  it('returns one page of results with the full total and page count', async () => {
    const first = await source.search({ page: 1, pageSize: 12 });
    expect(first.items).toHaveLength(12);
    expect(first.total).toBe(16);
    expect(first.page).toBe(1);
    expect(first.pageCount).toBe(2);
    const second = await source.search({ page: 2, pageSize: 12 });
    expect(second.items.map((vehicle) => vehicle.stockId)).toEqual([
      'CCD-104803',
      'CCD-104804',
      'CCD-104805',
      'CCD-104806',
    ]);
  });

  it('answers a page past the end with the last page, so the interface can correct the link', async () => {
    const result = await source.search({ page: 9, pageSize: 12 });
    expect(result.page).toBe(2);
    expect(result.items).toHaveLength(4);
  });

  it('returns every match on one page when no page size is given', async () => {
    const result = await source.search({});
    expect(result.items).toHaveLength(16);
    expect(result.pageCount).toBe(1);
  });

  it('reports page 1 of 1 for no results', async () => {
    const result = await source.search({ colours: ['red'], fuels: ['electric'], page: 3, pageSize: 12 });
    expect(result).toMatchObject({ total: 0, page: 1, pageCount: 1 });
  });
});
