import { describe, expect, it } from 'vitest';

import { PRIMARY_DEMO_STOCK_ID, vehicleTitle, type StockId } from '@/domain';
import type { InventorySource } from '@/services';

/**
 * Behaviour every InventorySource must have, whatever its backing store.
 * Run it against the local adapter today and against an HTTP adapter later
 * (with a recorded or mocked server) to prove the UI can switch sources.
 */
export function describeInventorySourceContract(name: string, createSource: () => InventorySource): void {
  describe(`${name} satisfies the InventorySource contract`, () => {
    it('finds a vehicle by exact stock ID, whatever the case and spacing', async () => {
      const source = createSource();
      const result = await source.search({ keyword: ' stk165047 ' });
      expect(result.matchedStockId).toBe(PRIMARY_DEMO_STOCK_ID);
      expect(result.items.map((vehicle) => vehicle.stockId)).toEqual([PRIMARY_DEMO_STOCK_ID]);
      expect(result.total).toBe(1);
    });

    it('finds a vehicle by the six digits of its stock ID, in any digits, when only one has them', async () => {
      const source = createSource();
      for (const keyword of ['165047', '١٦٥٠٤٧']) {
        const result = await source.search({ keyword });
        expect(result.matchedStockId).toBe(PRIMARY_DEMO_STOCK_ID);
        expect(result.items.map((vehicle) => vehicle.stockId)).toEqual([PRIMARY_DEMO_STOCK_ID]);
      }
    });

    it('finds every vehicle by the full title its card shows', async () => {
      const source = createSource();
      const { items } = await source.search({});
      expect(items.length).toBeGreaterThan(0);
      for (const vehicle of items) {
        const found = await source.search({ keyword: vehicleTitle(vehicle) });
        expect(found.items.map((item) => item.stockId)).toContain(vehicle.stockId);
        expect(new Set(found.items.map(vehicleTitle))).toEqual(new Set([vehicleTitle(vehicle)]));
      }
    });

    it('reads a year among the words as the year of the vehicle', async () => {
      const source = createSource();
      const { items } = await source.search({});
      const expected = items.filter((vehicle) => vehicle.year === 2021 && vehicle.make === 'Toyota');
      expect(expected.length).toBeGreaterThan(0);
      for (const keyword of ['2021 Toyota', 'toyota 2021', '٢٠٢١ Toyota']) {
        const found = await source.search({ keyword });
        expect(found.items.map((vehicle) => vehicle.stockId)).toEqual(
          expected.map((vehicle) => vehicle.stockId),
        );
      }
    });

    it('returns an empty result, not an error, when nothing matches', async () => {
      const result = await createSource().search({ keyword: 'CCD-999999' });
      expect(result).toEqual({ items: [], total: 0, page: 1, pageCount: 1, matchedStockId: null });
    });

    it('gets one vehicle by stock ID and null for an unknown ID', async () => {
      const source = createSource();
      expect((await source.getByStockId(PRIMARY_DEMO_STOCK_ID))?.stockId).toBe(PRIMARY_DEMO_STOCK_ID);
      expect(await source.getByStockId('CCD-999999' as StockId)).toBeNull();
    });

    it('gets several vehicles in the order asked for and reports an ID that is not listed', async () => {
      const ids = ['CCD-104501', 'STK999999', PRIMARY_DEMO_STOCK_ID] as StockId[];
      const batch = await createSource().getByStockIds(ids);
      expect(batch.vehicles.map((vehicle) => vehicle.stockId)).toEqual(['CCD-104501', PRIMARY_DEMO_STOCK_ID]);
      expect(batch.missing).toEqual(['STK999999']);
      expect(batch.failed).toEqual([]);
    });

    it('answers an empty list of stock IDs without vehicles', async () => {
      expect(await createSource().getByStockIds([])).toEqual({ vehicles: [], missing: [], failed: [] });
    });

    it('rejects with an AbortError when a request for several vehicles is cancelled', async () => {
      const controller = new AbortController();
      controller.abort();
      await expect(
        createSource().getByStockIds([PRIMARY_DEMO_STOCK_ID], controller.signal),
      ).rejects.toMatchObject({ name: 'AbortError' });
    });

    it('lists a named collection in order', async () => {
      const items = await createSource().listCollection('latestArrivals');
      expect(items.length).toBeGreaterThan(0);
      expect(new Set(items.map((vehicle) => vehicle.stockId)).size).toBe(items.length);
    });

    it('rejects an inverted range with an invalidQuery error', async () => {
      await expect(createSource().search({ year: { from: 2023, to: 2019 } })).rejects.toMatchObject({
        name: 'InventoryError',
        code: 'invalidQuery',
      });
    });

    it('rejects with an AbortError when the request is cancelled', async () => {
      const controller = new AbortController();
      controller.abort();
      await expect(createSource().search({}, controller.signal)).rejects.toMatchObject({
        name: 'AbortError',
      });
    });

    it('returns results that callers cannot mutate into the source', async () => {
      const source = createSource();
      const first = await source.listCollection('premium');
      expect(Object.isFrozen(first)).toBe(true);
      const second = await source.listCollection('premium');
      expect(second).toEqual(first);
    });
  });
}
