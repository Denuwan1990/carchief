/** Interface languages with complete catalogues. */
export const completeLanguages = ['en', 'fr', 'ar'] as const;

/** Languages offered in the selector that fall back to English with a notice. */
export const fallbackLanguages = ['es', 'pt', 'de', 'ru', 'sw', 'ja', 'zh'] as const;

export type CompleteLanguage = (typeof completeLanguages)[number];
export type FallbackLanguage = (typeof fallbackLanguages)[number];
export type InterfaceLanguage = CompleteLanguage | FallbackLanguage;
export type TextDirection = 'ltr' | 'rtl';

export interface LanguageOption {
  readonly code: InterfaceLanguage;
  /** Name of the language in that language, shown in the selector. */
  readonly nativeName: string;
  readonly complete: boolean;
}

export const defaultLanguage: CompleteLanguage = 'en';

export const languageOptions: readonly LanguageOption[] = [
  { code: 'en', nativeName: 'English', complete: true },
  { code: 'fr', nativeName: 'Français', complete: true },
  { code: 'ar', nativeName: 'العربية', complete: true },
  { code: 'es', nativeName: 'Español', complete: false },
  { code: 'pt', nativeName: 'Português', complete: false },
  { code: 'de', nativeName: 'Deutsch', complete: false },
  { code: 'ru', nativeName: 'Русский', complete: false },
  { code: 'sw', nativeName: 'Kiswahili', complete: false },
  { code: 'ja', nativeName: '日本語', complete: false },
  { code: 'zh', nativeName: '中文', complete: false },
];

const rightToLeft: ReadonlySet<string> = new Set<CompleteLanguage>(['ar']);

export function isInterfaceLanguage(value: string): value is InterfaceLanguage {
  return languageOptions.some((option) => option.code === value);
}

export function isCompleteLanguage(value: InterfaceLanguage): value is CompleteLanguage {
  return (completeLanguages as readonly string[]).includes(value);
}

/** The language the interface text is actually shown in: fallback languages show English. */
export function contentLanguageFor(language: InterfaceLanguage): CompleteLanguage {
  return isCompleteLanguage(language) ? language : defaultLanguage;
}

export function directionOf(language: CompleteLanguage): TextDirection {
  return rightToLeft.has(language) ? 'rtl' : 'ltr';
}
