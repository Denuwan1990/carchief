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
