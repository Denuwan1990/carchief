import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';

import { LocaleProvider } from '@/features/locale';
import type { InterfaceLanguage } from '@/i18n';

export interface RenderOptions {
  readonly language?: InterfaceLanguage;
  readonly route?: string;
}

/** Renders with the same providers the application uses, on an in-memory route. */
export function renderWithProviders(
  ui: ReactElement,
  { language = 'en', route = '/' }: RenderOptions = {},
): RenderResult {
  return render(
    <LocaleProvider initialLanguage={language}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </LocaleProvider>,
  );
}
