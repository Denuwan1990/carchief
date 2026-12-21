import type { CompleteLanguage } from './locales';
import ar from './messages/ar.json';
import en from './messages/en.json';
import fr from './messages/fr.json';

export type MessageCatalogue = Readonly<Record<string, string>>;

/**
 * Message catalogues by language. en.json is extracted from the source
 * (npm run i18n:extract); fr.json and ar.json are translations of it and are
 * checked for missing keys and matching ICU structure by npm run i18n:check.
 */
export const catalogues: Readonly<Record<CompleteLanguage, MessageCatalogue>> = { en, fr, ar };
