import { createContext, use, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nProvider } from 'react-aria-components';
import { IntlProvider } from 'react-intl';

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
  readonly initialLanguage?: InterfaceLanguage;
  readonly children: ReactNode;
}

/**
 * Single owner of the interface language. Feeds the same locale to
 * React Intl (messages and formatting) and React Aria (component behaviour and
 * direction), and keeps the document's lang and dir attributes in step.
 * Currency is a separate preference and never derives from the language.
 */
export function LocaleProvider({ initialLanguage = defaultLanguage, children }: LocaleProviderProps) {
  const [language, setLanguage] = useState<InterfaceLanguage>(initialLanguage);
  const contentLanguage = contentLanguageFor(language);
  const direction = directionOf(contentLanguage);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = contentLanguage;
    root.dir = direction;
  }, [contentLanguage, direction]);

  const state = useMemo<LanguageState>(
    () => ({
      language,
      contentLanguage,
      direction,
      isFallback: language !== contentLanguage,
      setLanguage,
    }),
    [language, contentLanguage, direction],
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
