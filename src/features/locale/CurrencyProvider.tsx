import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';

import { convertFromUsd, type CurrencyCode, type CurrencyDefinition, type ValueStore } from '@/domain';

export interface CurrencyState {
  readonly currency: CurrencyDefinition;
  readonly currencies: readonly CurrencyDefinition[];
  readonly setCurrency: (code: CurrencyCode) => void;
  /** Converts a base (USD) amount to the selected currency with its rounding step. */
  readonly convertFromUsd: (amountUsd: number) => number;
}

const CurrencyContext = createContext<CurrencyState | null>(null);

export interface CurrencyProviderProps {
  /** Available display currencies; the first is the default. Supplied by the app composition. */
  readonly currencies: readonly CurrencyDefinition[];
  /** Currency to start with (stories and tests). Wins over `store`. */
  readonly initialCurrency?: CurrencyCode | undefined;
  /** Where the choice is kept between page loads (the app passes session storage). Without it nothing is kept. */
  readonly store?: ValueStore<CurrencyCode> | undefined;
  readonly children: ReactNode;
}

/** Owner of the display currency. Independent of the interface language (a French reader may want USD). */
export function CurrencyProvider({ currencies, initialCurrency, store, children }: CurrencyProviderProps) {
  const [first] = currencies;
  if (!first) throw new Error('CurrencyProvider needs at least one currency');
  const [code, setCode] = useState<CurrencyCode>(() => {
    const wanted = initialCurrency ?? store?.load();
    return currencies.find((candidate) => candidate.code === wanted)?.code ?? first.code;
  });

  const setCurrency = useCallback(
    (next: CurrencyCode) => {
      if (!currencies.some((candidate) => candidate.code === next)) return;
      setCode(next);
      store?.save(next);
    },
    [currencies, store],
  );

  const value = useMemo<CurrencyState>(() => {
    const currency = currencies.find((candidate) => candidate.code === code) ?? first;
    return {
      currency,
      currencies,
      setCurrency,
      convertFromUsd: (amountUsd) => convertFromUsd(amountUsd, currency),
    };
  }, [code, currencies, first, setCurrency]);

  return <CurrencyContext value={value}>{children}</CurrencyContext>;
}

export function useCurrency(): CurrencyState {
  const state = use(CurrencyContext);
  if (state === null) throw new Error('useCurrency must be used inside CurrencyProvider');
  return state;
}
