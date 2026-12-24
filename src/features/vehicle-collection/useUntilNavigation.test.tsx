import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useNavigate, type NavigateOptions } from 'react-router';
import { describe, expect, it } from 'vitest';

import { useUntilNavigation } from './useUntilNavigation';

function renderHeld() {
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <MemoryRouter initialEntries={['/', '/?make=Toyota&page=99']}>{children}</MemoryRouter>
  );
  const { result } = renderHook(() => ({ held: useUntilNavigation<string>(), navigate: useNavigate() }), {
    wrapper,
  });
  act(() => {
    result.current.held[1]('open');
  });
  expect(result.current.held[0]).toBe('open');
  return {
    value: () => result.current.held[0],
    set: (value: string | null) => {
      act(() => {
        result.current.held[1](value);
      });
    },
    go: (to: string | number, options?: NavigateOptions) => {
      act(() => {
        if (typeof to === 'number') void result.current.navigate(to);
        else void result.current.navigate(to, options);
      });
    },
  };
}

describe('useUntilNavigation', () => {
  it.each([
    ['another page', '/quote', undefined],
    ['another search', '/?make=Honda', undefined],
    ['Back', -1, undefined],
    ['a link to the open address', '/?make=Toyota&page=99', { replace: true }],
    ['a replaced page', '/quote', { replace: true }],
  ] as const)('ends with %s', (_name, to, options) => {
    const state = renderHeld();
    state.go(to, options);
    expect(state.value()).toBeNull();
  });

  it('survives a correction of the address that the visitor did not ask for', () => {
    const state = renderHeld();
    state.go('/?make=Toyota', { replace: true });
    expect(state.value()).toBe('open');
    state.set(null);
    expect(state.value()).toBeNull();
  });

  it('ends with the next navigation after a correction', () => {
    const state = renderHeld();
    state.go('/?make=Toyota', { replace: true });
    state.go('/quote');
    expect(state.value()).toBeNull();
    state.go(-1);
    expect(state.value()).toBeNull();
  });
});
