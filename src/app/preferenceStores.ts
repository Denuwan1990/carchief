import {
  restoreDestination,
  type CurrencyCode,
  type CurrencyDefinition,
  type DestinationOptions,
  type DestinationSelection,
  type ValueStore,
} from '@/domain';
import { isInterfaceLanguage, type InterfaceLanguage } from '@/i18n';
import { createValueStore } from '@/services';

/** Storage keys of the visitor's preferences. Nothing personal is written under them. */
export const PREFERENCE_KEYS = {
  language: 'carchief.language',
  currency: 'carchief.currency',
  destination: 'carchief.destination',
} as const;

export function createLanguageStore(storage: Storage | null): ValueStore<InterfaceLanguage> {
  return createValueStore(storage, {
    key: PREFERENCE_KEYS.language,
    restore: (value) => (typeof value === 'string' && isInterfaceLanguage(value) ? value : null),
  });
}

export function createCurrencyStore(
  storage: Storage | null,
  currencies: readonly CurrencyDefinition[],
): ValueStore<CurrencyCode> {
  return createValueStore(storage, {
    key: PREFERENCE_KEYS.currency,
    restore: (value) => currencies.find((currency) => currency.code === value)?.code ?? null,
  });
}

export function createDestinationStore(
  storage: Storage | null,
  offered: DestinationOptions,
): ValueStore<DestinationSelection> {
  return createValueStore(storage, {
    key: PREFERENCE_KEYS.destination,
    restore: (value) => restoreDestination(value, offered),
  });
}
