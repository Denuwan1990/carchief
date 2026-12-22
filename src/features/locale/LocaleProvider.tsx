import { createContext, use, useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nProvider } from 'react-aria-components';
import { IntlProvider } from 'react-intl';

import type { ValueStore } from '@/domain';
import {
  catalogues,
  contentLanguageFor,
  defaultLanguage,
  directionOf,
  type CompleteLanguage,
  type InterfaceLanguage,
  type TextDirection,
} from '@/i18n';

export interface LanguageState {
  /** The language the visitor chose. */
  readonly language: InterfaceLanguage;
  /** The language the interface is shown in; English for fallback languages. */
  readonly contentLanguage: CompleteLanguage;
  readonly direction: TextDirection;
  /** True when the chosen language falls back to English. */
  readonly isFallback: boolean;
  readonly setLanguage: (language: InterfaceLanguage) => void;
}

const LanguageContext = createContext<LanguageState | null>(null);

export interface LocaleProviderProps {
  /** Language to start with (stories and tests). Wins over `store`. */
  readonly initialLanguage?: InterfaceLanguage | undefined;
  /** Where the choice is kept between page loads (the app passes session storage). Without it nothing is kept. */
  readonly store?: ValueStore<InterfaceLanguage> | undefined;
  readonly children: ReactNode;
}

/**
 * Single owner of the interface language. Feeds the same locale to
 * React Intl (messages and formatting) and React Aria (component behaviour and
 * direction), and keeps the document's lang and dir attributes in step.
 * Currency is a separate preference and never derives from the language. A
 * stored language is read before the first render, so the page never appears
 * in one language and then changes to another.
 */
export function LocaleProvider({ initialLanguage, store, children }: LocaleProviderProps) {
  const [language, setLanguageState] = useState<InterfaceLanguage>(
    () => initialLanguage ?? store?.load() ?? defaultLanguage,
  );
  const contentLanguage = contentLanguageFor(language);
  const direction = directionOf(contentLanguage);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = contentLanguage;
    root.dir = direction;
  }, [contentLanguage, direction]);

  const setLanguage = useCallback(
    (next: InterfaceLanguage) => {
      setLanguageState(next);
      store?.save(next);
    },
    [store],
  );

  const state = useMemo<LanguageState>(
    () => ({
      language,
      contentLanguage,
      direction,
      isFallback: language !== contentLanguage,
      setLanguage,
    }),
    [language, contentLanguage, direction, setLanguage],
  );

  return (
    <LanguageContext value={state}>
      <IntlProvider
        locale={contentLanguage}
        defaultLocale={defaultLanguage}
        messages={catalogues[contentLanguage]}
      >
        <I18nProvider locale={contentLanguage}>{children}</I18nProvider>
      </IntlProvider>
    </LanguageContext>
  );
}

export function useLanguage(): LanguageState {
  const state = use(LanguageContext);
  if (state === null) throw new Error('useLanguage must be used inside LocaleProvider');
  return state;
}
