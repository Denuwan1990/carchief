import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';

import { useWishlist, WishlistProvider } from './WishlistProvider';

const wrapper = ({ children }: { readonly children: ReactNode }) => (
  <WishlistProvider>{children}</WishlistProvider>
);
const a = 'CCD-104501' as StockId;

describe('useWishlist', () => {
  it('toggles a vehicle by stock ID', () => {
    const { result } = renderHook(() => useWishlist(), { wrapper });
    expect(result.current.isSaved(a)).toBe(false);
    act(() => {
      result.current.toggle(a);
    });
    expect(result.current.isSaved(a)).toBe(true);
    expect([...result.current.savedIds]).toEqual([a]);
    act(() => {
      result.current.toggle(a);
    });
    expect(result.current.isSaved(a)).toBe(false);
  });

  it('reports whether the toggle saved or removed the vehicle', () => {
    const { result } = renderHook(() => useWishlist(), { wrapper });
    let outcome = '';
    act(() => {
      outcome = result.current.toggle(a);
    });
    expect(outcome).toBe('saved');
    act(() => {
      outcome = result.current.toggle(a);
    });
    expect(outcome).toBe('removed');
  });

  it('accepts initial saved IDs for stories and tests', () => {
    const { result } = renderHook(() => useWishlist(), {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <WishlistProvider initialSaved={[a]}>{children}</WishlistProvider>
      ),
    });
    expect(result.current.isSaved(a)).toBe(true);
  });

  it('fails loudly outside the provider', () => {
    expect(() => renderHook(() => useWishlist())).toThrow('useWishlist must be used inside WishlistProvider');
  });
});

describe('useWishlist with a store (session persistence)', () => {
  it('starts from the stored list and writes each change in saved order', () => {
    const b = 'CCD-104502' as StockId;
    const saved: (readonly StockId[])[] = [];
    const store = { load: () => [a], save: (next: readonly StockId[]) => saved.push(next) };
    const { result } = renderHook(() => useWishlist(), {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <WishlistProvider store={store}>{children}</WishlistProvider>
      ),
    });
    expect(result.current.isSaved(a)).toBe(true);
    act(() => {
      result.current.toggle(b);
    });
    act(() => {
      result.current.toggle(a);
    });
    expect(saved).toEqual([[a, b], [b]]);
  });

  it('prefers the explicit initial list over the store', () => {
    const store = { load: () => [a], save: () => undefined };
    const { result } = renderHook(() => useWishlist(), {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <WishlistProvider initialSaved={[]} store={store}>
          {children}
        </WishlistProvider>
      ),
    });
    expect(result.current.savedIds.size).toBe(0);
  });
});
