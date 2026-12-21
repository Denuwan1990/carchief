import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { demoVehicles } from '@/data';
import { buildSearchCatalogue } from '@/domain';
import { LocalInventorySource } from '@/services';

import { InventoryProvider } from '../inventory';
import { emptySearch } from './searchCodec';
import { useInventorySearch } from './useInventorySearch';

const wrapper = ({ children }: { children: ReactNode }) => (
  <InventoryProvider source={new LocalInventorySource()} catalogue={buildSearchCatalogue(demoVehicles)}>
    {children}
  </InventoryProvider>
);

describe('useInventorySearch', () => {
  it('is idle without an applied search', () => {
    const { result } = renderHook(() => useInventorySearch(null), { wrapper });
    expect(result.current.status).toBe('idle');
  });

  it('runs the applied search through the inventory source', async () => {
    const { result } = renderHook(() => useInventorySearch({ ...emptySearch, make: 'Suzuki' }), { wrapper });
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(result.current.result?.items.map((vehicle) => vehicle.stockId)).toEqual([
      'STK165047',
      'CCD-104806',
    ]);
  });

  it('does not search again when the same search arrives as a new object', async () => {
    const { result, rerender } = renderHook(({ search }) => useInventorySearch(search), {
      wrapper,
      initialProps: { search: { ...emptySearch, make: 'Suzuki' } },
    });
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    rerender({ search: { ...emptySearch, make: 'Suzuki' } });
    expect(result.current.status).toBe('ready');
  });
});
