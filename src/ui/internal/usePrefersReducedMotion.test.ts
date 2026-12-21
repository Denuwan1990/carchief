import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePrefersReducedMotion } from './usePrefersReducedMotion';

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      media: query,
      matches: query === '(prefers-reduced-motion: reduce)' && matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.ccMotion;
});

describe('usePrefersReducedMotion', () => {
  it('is false without a system or preview preference', () => {
    stubReducedMotion(false);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
  });

  it('is true when the system asks for reduced motion', () => {
    stubReducedMotion(true);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);
  });

  it('follows the data-cc-motion preview attribute on the root element', async () => {
    stubReducedMotion(false);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
    document.documentElement.dataset.ccMotion = 'reduce';
    await waitFor(() => {
      expect(result.current).toBe(true);
    });
    delete document.documentElement.dataset.ccMotion;
    await waitFor(() => {
      expect(result.current).toBe(false);
    });
  });
});
