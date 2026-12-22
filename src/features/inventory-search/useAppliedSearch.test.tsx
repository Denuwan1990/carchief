import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation, useNavigate, useNavigationType } from 'react-router';
import { describe, expect, it } from 'vitest';

import { demoVehicles } from '@/data';
import { buildSearchCatalogue } from '@/domain';
import { LocalInventorySource } from '@/services';

import { InventoryProvider } from '../inventory';
import { emptySearch } from './searchCodec';
import { useAppliedSearch } from './useAppliedSearch';

const catalogue = buildSearchCatalogue(demoVehicles);

function setup(initial: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <InventoryProvider source={new LocalInventorySource()} catalogue={catalogue}>
      <MemoryRouter initialEntries={[initial]}>{children}</MemoryRouter>
    </InventoryProvider>
  );
  return renderHook(
    () => ({
      applied: useAppliedSearch(),
      location: useLocation(),
      navigationType: useNavigationType(),
      navigate: useNavigate(),
    }),
    { wrapper },
  );
}

describe('useAppliedSearch', () => {
  it('reads the applied search from the URL', () => {
    const { result } = setup('/?make=Suzuki');
    expect(result.current.applied.search?.make).toBe('Suzuki');
    expect(result.current.applied.notice).toBeNull();
  });

  it('replaces an invalid URL with its canonical form and keeps a notice', async () => {
    const { result } = setup('/?yearFrom=2024&yearTo=2018&make=Toyota&body=spaceship');
    await waitFor(() => {
      expect(result.current.location.search).toBe('?make=Toyota');
    });
    expect(result.current.navigationType).toBe('REPLACE');
    expect(result.current.applied.notice?.map((issue) => issue.kind)).toEqual([
      'invalidValue',
      'invertedRange',
    ]);
  });

  it('leaves a landing address with campaign parameters alone, without a notice', () => {
    const { result } = setup('/?utm_source=mail&utm_campaign=spring&gclid=1&fbclid=2');
    expect(result.current.location.search).toBe('?utm_source=mail&utm_campaign=spring&gclid=1&fbclid=2');
    expect(result.current.navigationType).toBe('POP');
    expect(result.current.applied.search).toBeNull();
    expect(result.current.applied.notice).toBeNull();
  });

  it('keeps campaign parameters after a corrected search, drops other unknown ones, and still explains the wrong value', async () => {
    const { result } = setup('/?utm_source=mail&debug=1&make=honda&body=spaceship');
    await waitFor(() => {
      expect(result.current.location.search).toBe('?make=Honda&utm_source=mail');
    });
    expect(result.current.navigationType).toBe('REPLACE');
    expect(result.current.applied.notice?.map((issue) => issue.key)).toEqual(['body']);
  });

  it('keeps campaign parameters when the page itself corrects the search', () => {
    const { result } = setup('/?browse=all&page=9&utm_source=mail');
    act(() => {
      result.current.applied.apply({ ...emptySearch, page: 2 }, { replace: true });
    });
    expect(result.current.location.search).toBe('?browse=all&page=2&utm_source=mail');
  });

  it('does not carry campaign parameters into the next search', () => {
    const { result } = setup('/?utm_source=mail');
    act(() => {
      result.current.applied.apply({ ...emptySearch, make: 'Honda' });
    });
    expect(result.current.location.search).toBe('?make=Honda');
  });

  it('normalises silently when nothing was dropped', async () => {
    const { result } = setup('/?sort=recommended&make=honda');
    await waitFor(() => {
      expect(result.current.location.search).toBe('?make=Honda');
    });
    expect(result.current.applied.notice).toBeNull();
  });

  it('pushes a new history entry when a search is applied, and Back restores the previous one', async () => {
    const { result } = setup('/?make=Toyota');
    act(() => {
      result.current.applied.apply({ ...emptySearch, make: 'Honda' });
    });
    expect(result.current.location.search).toBe('?make=Honda');
    expect(result.current.navigationType).toBe('PUSH');
    act(() => {
      void result.current.navigate(-1);
    });
    await waitFor(() => {
      expect(result.current.applied.search?.make).toBe('Toyota');
    });
  });

  it('does not push when the applied search is unchanged', () => {
    const { result } = setup('/?make=Toyota');
    let pushed = true;
    act(() => {
      pushed = result.current.applied.apply({ ...emptySearch, make: 'Toyota' });
    });
    expect(pushed).toBe(false);
    expect(result.current.navigationType).toBe('POP');
  });

  it('clears the search back to the home page', () => {
    const { result } = setup('/?make=Toyota');
    act(() => {
      result.current.applied.apply(null);
    });
    expect(result.current.location.search).toBe('');
    expect(result.current.applied.search).toBeNull();
  });

  it('clears the notice when a new search is applied', async () => {
    const { result } = setup('/?make=Ferrari');
    await waitFor(() => {
      expect(result.current.applied.notice).not.toBeNull();
    });
    act(() => {
      result.current.applied.apply({ ...emptySearch, make: 'Mazda' });
    });
    expect(result.current.applied.notice).toBeNull();
  });
});
