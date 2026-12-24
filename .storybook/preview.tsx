import '../src/ui/styles.css';

import type { Decorator, Preview } from '@storybook/react-vite';
import { useEffect, type ReactNode } from 'react';
import { expect } from 'storybook/test';

import { demoCurrencies } from '../src/data';
import { CurrencyProvider, LocaleProvider } from '../src/features/locale';
import { isInterfaceLanguage } from '../src/i18n';

/** Wraps every story in the application's locale provider; remounts when the toolbar locale changes. */
const withLocale: Decorator = (Story, context) => {
  const requested = String(context.globals.locale ?? 'en');
  const language = isInterfaceLanguage(requested) ? requested : 'en';
  return (
    <LocaleProvider key={language} initialLanguage={language}>
      <Story />
    </LocaleProvider>
  );
};

/** Supplies the display currency (fixed demonstration rates); remounts when the toolbar currency changes. */
const withCurrency: Decorator = (Story, context) => {
  const currency = String(context.globals.currency ?? 'USD');
  return (
    <CurrencyProvider key={currency} currencies={demoCurrencies} initialCurrency={currency}>
      <Story />
    </CurrencyProvider>
  );
};

/** Applies the reduced-motion preview through the same hook the global stylesheet honours. */
function MotionPreference({ reduce, children }: { readonly reduce: boolean; readonly children: ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    if (reduce) root.dataset.ccMotion = 'reduce';
    else delete root.dataset.ccMotion;
  }, [reduce]);
  return children;
}

const withMotion: Decorator = (Story, context) => (
  <MotionPreference reduce={context.globals.motion === 'reduce'}>
    <Story />
  </MotionPreference>
);

const viewport = (name: string, width: number, height: number, type: 'mobile' | 'tablet' | 'desktop') => ({
  name,
  styles: { width: `${width}px`, height: `${height}px` },
  type,
});

/**
 * Each story starts like a fresh page. React Aria keeps one live announcer for
 * the document and leaves each message for 7 seconds; a message from a pending
 * button can refer to an element the previous story removed. Clearing the
 * messages between stories (what React Aria's own clearAnnouncer does) keeps
 * stories independent of their order. Each story's own DOM is still checked by axe.
 */
const clearLiveAnnouncements = () => {
  for (const log of document.querySelectorAll('[data-live-announcer] [role="log"]')) log.replaceChildren();
};

const viewports = {
  reflow320: viewport('Reflow 320', 320, 640, 'mobile'),
  phone390: viewport('Phone 390', 390, 844, 'mobile'),
  tablet768: viewport('Tablet 768', 768, 1024, 'tablet'),
  desktop1024: viewport('Desktop 1024', 1024, 768, 'desktop'),
  desktop1440: viewport('Desktop 1440', 1440, 900, 'desktop'),
};

/**
 * A story that names a viewport must really have been drawn at that width. A
 * setting that Storybook does not know is ignored without a message, and a
 * reflow check at full width then passes without checking anything.
 */
const expectNamedWidth = async (globals: Readonly<Record<string, unknown>>) => {
  const named = (globals.viewport as { value?: string } | undefined)?.value;
  if (named === undefined) return;
  await expect(Object.keys(viewports)).toContain(named);
  await expect(`${String(window.innerWidth)}px`).toBe(
    viewports[named as keyof typeof viewports].styles.width,
  );
};

const preview: Preview = {
  beforeEach: () => {
    clearLiveAnnouncements();
    return clearLiveAnnouncements;
  },
  afterEach: async ({ globals, viewMode }) => {
    if (viewMode === 'story') await expectNamedWidth(globals);
  },
  decorators: [withMotion, withCurrency, withLocale],
  globalTypes: {
    locale: {
      description: 'Interface language',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'fr', title: 'Français' },
          { value: 'ar', title: 'العربية (RTL)' },
          { value: 'de', title: 'Deutsch (English fallback)' },
        ],
        dynamicTitle: true,
      },
    },
    currency: {
      description: 'Display currency (fixed demonstration rates)',
      toolbar: {
        title: 'Currency',
        icon: 'credit',
        items: demoCurrencies.map((currency) => ({ value: currency.code, title: currency.code })),
        dynamicTitle: true,
      },
    },
    motion: {
      description: 'Motion preference',
      toolbar: {
        title: 'Motion',
        icon: 'transfer',
        items: [
          { value: 'no-preference', title: 'Full motion' },
          { value: 'reduce', title: 'Reduced motion' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { locale: 'en', currency: 'USD', motion: 'no-preference' },
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
    // The whole page first, then the layers from foundations up to automotive components.
    options: {
      storySort: { order: ['Pages', 'Foundations', 'Primitives', 'Composites', 'Patterns', 'Automotive'] },
    },
    viewport: {
      options: viewports,
    },
  },
};

export default preview;
