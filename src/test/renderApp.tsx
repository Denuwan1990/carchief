import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, useLocation } from 'react-router';

import { AppProviders, type AppProvidersProps } from '@/app/AppProviders';
import { LocaleProvider } from '@/features/locale';
import type { InterfaceLanguage } from '@/i18n';

export interface RenderAppOptions extends Omit<AppProvidersProps, 'children'> {
  readonly language?: InterfaceLanguage;
  readonly route?: string;
}

/** Shows the current location for assertions on URL state. */
export function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location">{`${location.pathname}${location.search}`}</span>;
}

/** Renders inside every application provider on an in-memory route, like the real app shell. */
export function renderInApp(
  ui: ReactElement,
  { language = 'en', route = '/', ...providers }: RenderAppOptions = {},
): RenderResult {
  return render(
    <LocaleProvider initialLanguage={language}>
      <MemoryRouter initialEntries={[route]}>
        <AppProviders {...providers}>
          {ui}
          <LocationProbe />
        </AppProviders>
      </MemoryRouter>
    </LocaleProvider>,
  );
}
