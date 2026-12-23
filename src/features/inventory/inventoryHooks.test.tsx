import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { demoVehicles } from '@/data';
import { buildSearchCatalogue, type StockId, type VehicleSummary } from '@/domain';
import { LocalInventorySource, type InventorySource, type LocalInventorySourceOptions } from '@/services';
import { LookupSource } from '@/test/lookupSource';

import { InventoryProvider } from './InventoryProvider';
import { useCollection } from './useCollection';
import { useVehicleLookup } from './useVehicleLookup';

const catalogue = buildSearchCatalogue(demoVehicles);
const wrapperFor =
  (options: LocalInventorySourceOptions = {}) =>
  ({ children }: { children: ReactNode }) => (
    <InventoryProvider source={new LocalInventorySource(options)} catalogue={catalogue}>
      {children}
    </InventoryProvider>
  );

describe('useCollection', () => {
  it('loads a collection in its curated order', async () => {
    const { result } = renderHook(() => useCollection('latestArrivals'), { wrapper: wrapperFor() });
    expect(result.current.status).toBe('loading');
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(result.current.vehicles[0]?.stockId).toBe('STK165047');
  });

  it('reports an empty collection as empty, not as ready', async () => {
    const { result } = renderHook(() => useCollection('premium'), {
      wrapper: wrapperFor({ emptyCollections: ['premium'] }),
    });
    await waitFor(() => {
      expect(result.current.status).toBe('empty');
    });
  });

  it('recovers from a failure on retry', async () => {
    const { result } = renderHook(() => useCollection('recommended'), {
      wrapper: wrapperFor({ simulation: { failures: 1 } }),
    });
    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    result.current.retry();
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
  });
});

describe('useVehicleLookup', () => {
  const lookup = (ids: readonly string[], source: InventorySource = new LocalInventorySource()) =>
    renderHook(({ stockIds }) => useVehicleLookup(stockIds), {
      initialProps: { stockIds: ids as readonly StockId[] },
      wrapper: ({ children }: { children: ReactNode }) => (
        <InventoryProvider source={source} catalogue={catalogue}>
          {children}
        </InventoryProvider>
      ),
    });
  const idsOf = (vehicles: readonly VehicleSummary[]) => vehicles.map((vehicle) => vehicle.stockId);

  it('returns vehicles in the order of the stock IDs and names the unknown ones', async () => {
    const { result } = lookup(['CCD-104502', 'CCD-999999', 'STK165047']);
    expect(result.current.status).toBe('loading');
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(idsOf(result.current.vehicles)).toEqual(['CCD-104502', 'STK165047']);
    expect(result.current.missing).toEqual(['CCD-999999']);
    expect(result.current.failed).toEqual([]);
  });

  it('returns nothing for an empty list', () => {
    const { result } = lookup([]);
    expect(result.current).toMatchObject({ status: 'idle', vehicles: [], missing: [], failed: [] });
  });

  it('asks once for three vehicles', async () => {
    const source = new LookupSource();
    const { result } = lookup(['CCD-104502', 'CCD-104501', 'STK165047'], source);
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(source.asked).toEqual([['CCD-104502', 'CCD-104501', 'STK165047']]);
  });

  it('keeps the vehicles that arrived when one fails, also during the retry, then completes', async () => {
    const source = new LookupSource();
    source.failed = ['CCD-104501'];
    const { result } = lookup(['CCD-104501', 'STK165047'], source);
    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(idsOf(result.current.vehicles)).toEqual(['STK165047']);
    expect(result.current.failed).toEqual(['CCD-104501']);
    source.failed = [];
    act(() => {
      result.current.retry();
    });
    expect(result.current).toMatchObject({ status: 'error', isRetrying: true, failed: ['CCD-104501'] });
    expect(idsOf(result.current.vehicles)).toEqual(['STK165047']);
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(result.current.isRetrying).toBe(false);
    expect(idsOf(result.current.vehicles)).toEqual(['CCD-104501', 'STK165047']);
  });

  it('names every vehicle as failed when the whole request fails', async () => {
    const source = new LookupSource();
    source.isDown = true;
    const { result } = lookup(['CCD-104501', 'STK165047'], source);
    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current).toMatchObject({ vehicles: [], missing: [], failed: ['CCD-104501', 'STK165047'] });
  });

  it('keeps the vehicles still selected when a changed list cannot be loaded', async () => {
    const source = new LookupSource();
    const { result, rerender } = lookup(['CCD-104501', 'STK165047'], source);
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    source.isDown = true;
    rerender({ stockIds: ['STK165047', 'CCD-104502'] as StockId[] });
    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(idsOf(result.current.vehicles)).toEqual(['STK165047']);
    expect(result.current.failed).toEqual(['CCD-104502']);
  });

  it('keeps naming a failed vehicle while a changed list loads, and calls the load a retry', async () => {
    const source = new LookupSource({ simulation: { latencyMs: 20 } });
    source.isDown = true;
    const { result, rerender } = lookup(['CCD-104501', 'STK165047'], source);
    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    rerender({ stockIds: ['STK165047', 'CCD-104502'] as unknown as readonly StockId[] });
    // The new vehicle is only loading: nothing is known about it yet.
    expect(result.current).toMatchObject({ status: 'error', isRetrying: true, failed: ['STK165047'] });
    source.isDown = false;
    await waitFor(() => {
      expect(result.current).toMatchObject({ status: 'ready', isRetrying: false, failed: [] });
    });
    expect(idsOf(result.current.vehicles)).toEqual(['STK165047', 'CCD-104502']);
  });
});
