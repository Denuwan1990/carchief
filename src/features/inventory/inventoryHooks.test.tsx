import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { demoVehicles } from '@/data';
import { buildSearchCatalogue, type StockId } from '@/domain';
import { LocalInventorySource, type LocalInventorySourceOptions } from '@/services';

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
  it('returns vehicles in the order of the stock IDs and skips unknown IDs', async () => {
    const ids = ['CCD-104502', 'CCD-999999', 'STK165047'] as StockId[];
    const { result } = renderHook(() => useVehicleLookup(ids), { wrapper: wrapperFor() });
    await waitFor(() => {
      expect(result.current).toHaveLength(2);
    });
    expect(result.current.map((vehicle) => vehicle.stockId)).toEqual(['CCD-104502', 'STK165047']);
  });

  it('returns nothing for an empty list', () => {
    const { result } = renderHook(() => useVehicleLookup([]), { wrapper: wrapperFor() });
    expect(result.current).toEqual([]);
  });
});
