import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';

import { CompareProvider, useCompare } from './CompareProvider';

const wrapper = ({ children }: { readonly children: ReactNode }) => (
  <CompareProvider>{children}</CompareProvider>
);
const ids = ['CCD-100001', 'CCD-100002', 'CCD-100003', 'CCD-100004'] as StockId[];

describe('useCompare', () => {
  it('applies the limit of three and reports the outcome', () => {
    const { result } = renderHook(() => useCompare(), { wrapper });
    const outcomes: string[] = [];
    for (const id of ids) {
      act(() => {
        outcomes.push(result.current.toggle(id));
      });
    }
    expect(outcomes).toEqual(['added', 'added', 'added', 'limitReached']);
    expect(result.current.selection).toEqual(ids.slice(0, 3));
    expect(result.current.statusOf(ids[3]!)).toBe('limitReached');
    expect(result.current.statusOf(ids[0]!)).toBe('selected');
  });

  it('frees a place when a vehicle is removed', () => {
    const { result } = renderHook(() => useCompare(), {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <CompareProvider initialSelection={ids.slice(0, 3)}>{children}</CompareProvider>
      ),
    });
    act(() => {
      result.current.toggle(ids[1]!);
    });
    expect(result.current.statusOf(ids[3]!)).toBe('available');
  });

  it('clears the selection', () => {
    const { result } = renderHook(() => useCompare(), { wrapper });
    act(() => {
      result.current.toggle(ids[0]!);
      result.current.clear();
    });
    expect(result.current.selection).toEqual([]);
  });
});

function fakeStore(initial: readonly StockId[] = []) {
  const saved: (readonly StockId[])[] = [];
  return { saved, store: { load: () => initial, save: (next: readonly StockId[]) => saved.push(next) } };
}

describe('useCompare with a store (session persistence)', () => {
  it('starts from the stored selection and writes every change', () => {
    const { saved, store } = fakeStore(ids.slice(0, 2));
    const { result } = renderHook(() => useCompare(), {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <CompareProvider store={store}>{children}</CompareProvider>
      ),
    });
    expect(result.current.selection).toEqual(ids.slice(0, 2));
    act(() => {
      result.current.toggle(ids[2]!);
    });
    act(() => {
      result.current.clear();
    });
    expect(saved).toEqual([ids.slice(0, 3), []]);
  });

  it('does not write when a fourth vehicle is refused', () => {
    const { saved, store } = fakeStore(ids.slice(0, 3));
    const { result } = renderHook(() => useCompare(), {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <CompareProvider store={store}>{children}</CompareProvider>
      ),
    });
    act(() => {
      result.current.toggle(ids[3]!);
    });
    expect(saved).toEqual([]);
  });

  it('restores a cleared selection, keeps later additions and writes the result', () => {
    const { saved, store } = fakeStore(ids.slice(0, 3));
    const { result } = renderHook(() => useCompare(), {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <CompareProvider store={store}>{children}</CompareProvider>
      ),
    });
    act(() => {
      result.current.clear();
    });
    act(() => {
      result.current.toggle(ids[3]!);
    });
    let restored = -1;
    act(() => {
      restored = result.current.restore(ids.slice(0, 3));
    });
    expect(restored).toBe(2);
    expect(result.current.selection).toEqual([ids[3], ids[0], ids[1]]);
    expect(saved.at(-1)).toEqual([ids[3], ids[0], ids[1]]);
  });
});
