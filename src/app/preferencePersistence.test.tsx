import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from './App';

const stored = (key: string) => window.sessionStorage.getItem(key);
const put = (key: string, value: unknown) => {
  window.sessionStorage.setItem(key, JSON.stringify({ version: 1, value }));
};
const footer = () => screen.getByRole('contentinfo');
const languageSelect = () =>
  within(footer()).getByRole<HTMLSelectElement>('combobox', { name: /Language|Langue|اللغة/ });
const currencySelect = () =>
  within(footer()).getByRole<HTMLSelectElement>('combobox', { name: /Currency|Devise|العملة/ });

/** A reload builds the page again from nothing but the address and the tab's storage. */
function reload(current: ReturnType<typeof render>) {
  current.unmount();
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
  return render(<App />);
}

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/quote');
});

afterEach(() => {
  vi.restoreAllMocks();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
});

describe('language, currency and destination after a reload', () => {
  it.each([
    ['fr', 'ltr', 'Demander un devis'],
    ['ar', 'rtl', 'اطلب عرض سعر'],
    ['en', 'ltr', 'Request a quote'],
  ])('comes back in %s with the right direction, from the first render', async (language, dir, heading) => {
    const user = userEvent.setup();
    if (language === 'en') put('carchief.language', 'fr');
    const first = render(<App />);
    await user.selectOptions(languageSelect(), language);
    reload(first);
    // Read at once: nothing is awaited, so a first render in another language would fail here.
    expect(document.documentElement).toHaveAttribute('lang', language);
    expect(document.documentElement).toHaveAttribute('dir', dir);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(languageSelect()).toHaveValue(language);
  });

  it('keeps the currency separately from the language', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await user.selectOptions(currencySelect(), 'JPY');
    const second = reload(first);
    expect(currencySelect()).toHaveValue('JPY');
    expect(languageSelect()).toHaveValue('en');
    await user.selectOptions(languageSelect(), 'fr');
    reload(second);
    expect(currencySelect()).toHaveValue('JPY');
    expect(languageSelect()).toHaveValue('fr');
  });

  it('keeps the destination country and port, and a country without a port', async () => {
    const user = userEvent.setup();
    const main = () => within(screen.getByRole('main'));
    const country = () => main().getByRole('combobox', { name: /Destination country/ });
    const port = () => main().getByRole('combobox', { name: /Port of arrival/ });
    const first = render(<App />);
    await user.selectOptions(country(), 'LK');
    await user.selectOptions(port(), 'LKHBA');
    const second = reload(first);
    expect(country()).toHaveValue('LK');
    expect(port()).toHaveValue('LKHBA');
    await user.selectOptions(country(), 'KE');
    reload(second);
    expect(country()).toHaveValue('KE');
    expect(port()).toHaveValue('');
  });

  it('writes nothing until the visitor chooses, and only the four approved values then', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(window.sessionStorage).toHaveLength(0);
    await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Amaya Perera');
    await user.selectOptions(currencySelect(), 'EUR');
    await user.selectOptions(languageSelect(), 'fr');
    await user.selectOptions(
      within(screen.getByRole('main')).getByRole('combobox', { name: /Port d/ }),
      'LKHBA',
    );
    expect(Object.fromEntries(Object.entries(window.sessionStorage))).toEqual({
      'carchief.currency': '{"version":1,"value":"EUR"}',
      'carchief.language': '{"version":1,"value":"fr"}',
      'carchief.destination': '{"version":1,"value":{"countryCode":"LK","portId":"LKHBA"}}',
    });
    expect(window.localStorage).toHaveLength(0);
  });

  it('starts with the defaults when the stored values are corrupted or not supported', () => {
    window.sessionStorage.setItem('carchief.language', '{broken');
    put('carchief.currency', 'XYZ');
    put('carchief.destination', { countryCode: 'ZZ', portId: 'LKHBA' });
    render(<App />);
    expect(languageSelect()).toHaveValue('en');
    expect(currencySelect()).toHaveValue('USD');
    expect(
      within(screen.getByRole('main')).getByRole('combobox', { name: /Destination country/ }),
    ).toHaveValue('');
  });

  it('does not let a stored destination change a shared search', async () => {
    put('carchief.destination', { countryCode: 'LK', portId: 'LKHBA' });
    window.history.replaceState(null, '', '/?make=Mazda&location=GB');
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'Search results' })).toBeInTheDocument();
    });
    expect(window.location.search).toBe('?make=Mazda&location=GB');
  });

  it('keeps choices for the page when storage refuses to write', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    render(<App />);
    await user.selectOptions(languageSelect(), 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(stored('carchief.language')).toBeNull();
  });
});
