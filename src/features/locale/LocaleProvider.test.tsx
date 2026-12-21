import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocale } from 'react-aria-components';
import { useIntl } from 'react-intl';
import { afterEach, describe, expect, it } from 'vitest';

import type { InterfaceLanguage } from '@/i18n';

import { LocaleProvider, useLanguage } from './LocaleProvider';

/** Reads the locale from all three consumers so one test can compare them. */
function Probe() {
  const intl = useIntl();
  const aria = useLocale();
  const { language, contentLanguage, direction, isFallback, setLanguage } = useLanguage();
  return (
    <div>
      <p data-testid="language">{language}</p>
      <p data-testid="content">{contentLanguage}</p>
      <p data-testid="direction">{direction}</p>
      <p data-testid="fallback">{String(isFallback)}</p>
      <p data-testid="intl-locale">{intl.locale}</p>
      <p data-testid="aria">{`${aria.locale} ${aria.direction}`}</p>
      <p data-testid="skip">{intl.formatMessage({ id: 'app.skipToContent' })}</p>
      <p data-testid="price">{intl.formatNumber(1500, { style: 'currency', currency: 'USD' })}</p>
      <button
        type="button"
        onClick={() => {
          setLanguage('ar');
        }}
      >
        Arabic
      </button>
      <button
        type="button"
        onClick={() => {
          setLanguage('de');
        }}
      >
        German
      </button>
    </div>
  );
}

function renderWith(language: InterfaceLanguage) {
  return render(
    <LocaleProvider initialLanguage={language}>
      <Probe />
    </LocaleProvider>,
  );
}

const text = (id: string) => screen.getByTestId(id).textContent;

afterEach(() => {
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
});

describe('LocaleProvider', () => {
  it('gives React Intl, React Aria and the document the same English locale', () => {
    renderWith('en');
    expect(text('intl-locale')).toBe('en');
    expect(text('aria')).toBe('en ltr');
    expect(text('skip')).toBe('Skip to main content');
    expect(text('price')).toBe('$1,500.00');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('uses the French catalogue and French number formatting', () => {
    renderWith('fr');
    expect(text('intl-locale')).toBe('fr');
    expect(text('aria')).toBe('fr ltr');
    expect(text('skip')).toBe('Aller au contenu principal');
    expect(text('price')).toContain('500');
    expect(text('price')).not.toBe('$1,500.00');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('switches React Aria and the document to right to left for Arabic', () => {
    renderWith('ar');
    expect(text('intl-locale')).toBe('ar');
    expect(text('aria')).toBe('ar rtl');
    expect(text('direction')).toBe('rtl');
    expect(text('skip')).toBe('انتقل إلى المحتوى الرئيسي');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('shows English content for a fallback language and says so', () => {
    renderWith('de');
    expect(text('language')).toBe('de');
    expect(text('content')).toBe('en');
    expect(text('fallback')).toBe('true');
    expect(text('aria')).toBe('en ltr');
    expect(document.documentElement.lang).toBe('en');
  });

  it('updates every consumer and the document when the language changes', async () => {
    const user = userEvent.setup();
    renderWith('en');
    await user.click(screen.getByRole('button', { name: 'Arabic' }));
    expect(text('aria')).toBe('ar rtl');
    expect(text('intl-locale')).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    await user.click(screen.getByRole('button', { name: 'German' }));
    expect(text('aria')).toBe('en ltr');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('refuses to be used outside the provider', () => {
    function Outside() {
      useLanguage();
      return null;
    }
    const silence = console.error;
    console.error = () => undefined;
    try {
      expect(() => render(<Outside />)).toThrow('useLanguage must be used inside LocaleProvider');
    } finally {
      console.error = silence;
    }
  });
});
