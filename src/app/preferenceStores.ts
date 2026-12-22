import { demoCurrencies, destinationCountries, ports } from '@/data';
import { restoreDestination, type CurrencyCode, type DestinationSelection, type ValueStore } from '@/domain';
import { isInterfaceLanguage, type InterfaceLanguage } from '@/i18n';
import { createValueStore } from '@/services';

/** Storage keys of the visitor's preferences. Nothing personal is written under them. */
export const PREFERENCE_KEYS = {
  language: 'carchief.language',
  currency: 'carchief.currency',
  destination: 'carchief.destination',
} as const;

const destinationOptions = { countries: destinationCountries.map((country) => country.code), ports };

export function createLanguageStore(storage: Storage | null): ValueStore<InterfaceLanguage> {
  return createValueStore(storage, {
    key: PREFERENCE_KEYS.language,
    restore: (value) => (typeof value === 'string' && isInterfaceLanguage(value) ? value : null),
  });
}

export function createCurrencyStore(storage: Storage | null): ValueStore<CurrencyCode> {
  return createValueStore(storage, {
    key: PREFERENCE_KEYS.currency,
    restore: (value) => demoCurrencies.find((currency) => currency.code === value)?.code ?? null,
  });
}

export function createDestinationStore(storage: Storage | null): ValueStore<DestinationSelection> {
  return createValueStore(storage, {
    key: PREFERENCE_KEYS.destination,
    restore: (value) => restoreDestination(value, destinationOptions),
  });
}
