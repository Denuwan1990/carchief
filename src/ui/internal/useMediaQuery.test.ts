import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useMediaQuery } from './useMediaQuery';

type Listener = () => void;

/** Minimal controllable matchMedia: every query matches while `state.matches` is true. */
function installMatchMedia(initial: boolean) {
  const state = { matches: initial, listeners: new Set<Listener>() };
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      media: query,
      get matches() {
        return state.matches;
      },
      addEventListener: (_type: string, listener: Listener) => {
        state.listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: Listener) => {
        state.listeners.delete(listener);
      },
    })),
  );
  return {
    state,
    set(matches: boolean) {
      state.matches = matches;
      for (const listener of state.listeners) listener();
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useMediaQuery', () => {
  it('returns false when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined);
    const { result } = renderHook(() => useMediaQuery('(width >= 48em)'));
    expect(result.current).toBe(false);
  });

  it('returns the current match and follows changes', () => {
    const media = installMatchMedia(true);
    const { result } = renderHook(() => useMediaQuery('(width >= 48em)'));
    expect(result.current).toBe(true);
    act(() => {
      media.set(false);
    });
    expect(result.current).toBe(false);
  });

  it('stops listening when unmounted', () => {
    const media = installMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery('(width >= 48em)'));
    expect(media.state.listeners.size).toBe(1);
    unmount();
    expect(media.state.listeners.size).toBe(0);
  });
});
