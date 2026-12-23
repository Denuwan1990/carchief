import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LocaleProvider } from '@/features/locale';
import { localReferenceData } from '@/services';

import type * as servicesModule from './services';

const services = vi.hoisted(() => ({ hasLocalData: true }));
vi.mock('./services', async (importOriginal) => {
  const original = await importOriginal<typeof servicesModule>();
  return {
    ...original,
    get initialReferenceData() {
      return services.hasLocalData ? original.initialReferenceData : null;
    },
  };
});

const { AppProviders } = await import('./AppProviders');

const page = (props: Partial<Parameters<typeof AppProviders>[0]> = {}) => (
  <LocaleProvider initialLanguage="en">
    <MemoryRouter>
      <AppProviders {...props}>content</AppProviders>
    </MemoryRouter>
  </LocaleProvider>
);

afterEach(() => {
  services.hasLocalData = true;
  vi.restoreAllMocks();
});

describe('AppProviders reference data', () => {
  it('is ready on the first render in local mode, without a loading step', () => {
    render(page());
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  it('is an error for the developer when no data is chosen and none is given', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    services.hasLocalData = false;
    expect(() => render(page())).toThrow(/needs reference data/);
    expect(() => render(page({ referenceData: localReferenceData() }))).not.toThrow();
  });
});
