import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router';

import { demoCurrencies } from '@/data';
import type { CurrencyCode } from '@/domain';
import { CurrencyProvider, LocaleProvider } from '@/features/locale';
import type { InterfaceLanguage } from '@/i18n';

export interface RenderOptions {
  readonly language?: InterfaceLanguage;
  readonly currency?: CurrencyCode;
  readonly route?: string;
}

/** Renders with the same providers the application uses, on an in-memory route. */
export function renderWithProviders(
  ui: ReactElement,
  { language = 'en', currency = 'USD', route = '/' }: RenderOptions = {},
): RenderResult {
  const wrap = (node: ReactNode) => (
    <LocaleProvider initialLanguage={language}>
      <CurrencyProvider currencies={demoCurrencies} initialCurrency={currency}>
        <MemoryRouter initialEntries={[route]}>{node}</MemoryRouter>
      </CurrencyProvider>
    </LocaleProvider>
  );
  const result = render(wrap(ui));
  return {
    ...result,
    rerender: (next: ReactNode) => {
      result.rerender(wrap(next));
    },
  };
}
