import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import type { CurrencyDefinition } from '@/domain';

import { CurrencyProvider, useCurrency } from './CurrencyProvider';

const currencies: readonly CurrencyDefinition[] = [
  { code: 'USD', ratePerUsd: 1, roundingStep: 100 },
  { code: 'EUR', ratePerUsd: 0.92, roundingStep: 100 },
];

const wrapper = ({ children }: { readonly children: ReactNode }) => (
  <CurrencyProvider currencies={currencies}>{children}</CurrencyProvider>
);

describe('useCurrency', () => {
  it('starts with the first currency and converts base prices', () => {
    const { result } = renderHook(() => useCurrency(), { wrapper });
    expect(result.current.currency.code).toBe('USD');
    expect(result.current.convertFromUsd(14900)).toBe(14900);
  });

  it('switches currency independently of the language', () => {
    const { result } = renderHook(() => useCurrency(), { wrapper });
    act(() => {
      result.current.setCurrency('EUR');
    });
    expect(result.current.currency.code).toBe('EUR');
    expect(result.current.convertFromUsd(14900)).toBe(13700);
  });

  it('ignores an unknown currency code', () => {
    const { result } = renderHook(() => useCurrency(), { wrapper });
    act(() => {
      result.current.setCurrency('XYZ');
    });
    expect(result.current.currency.code).toBe('USD');
  });

  it('honours an initial currency', () => {
    const { result } = renderHook(() => useCurrency(), {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <CurrencyProvider currencies={currencies} initialCurrency="EUR">
          {children}
        </CurrencyProvider>
      ),
    });
    expect(result.current.currency.code).toBe('EUR');
  });
});
