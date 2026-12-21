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
    await expect(source.search({})).resolves.toEqual({ items: [], total: 0, matchedStockId: null });
    await expect(source.getByStockId('STK165047' as StockId)).resolves.toBeNull();
  });
});
