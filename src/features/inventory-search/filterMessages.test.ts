import { createIntl } from 'react-intl';
import { describe, expect, it } from 'vitest';

import { catalogues } from '@/i18n';

import { filterMessages } from './filterMessages';

const format = (locale: 'en' | 'fr' | 'ar', count: number) =>
  createIntl({ locale, messages: catalogues[locale] }).formatMessage(filterMessages.show, { count });

describe('drawer action plural forms', () => {
  it.each([
    [0, 'Show results'],
    [1, 'Show 1 vehicle'],
    [12, 'Show 12 vehicles'],
  ])('English %i', (count, expected) => {
    expect(format('en', count)).toBe(expected);
  });

  it.each([
    [1, 'Afficher 1 véhicule'],
    [2, 'Afficher 2 véhicules'],
  ])('French %i', (count, expected) => {
    expect(format('fr', count)).toBe(expected);
  });

  // Arabic has distinct forms for one, two, few (3 to 10) and many (11 and up).
  it.each([
    [0, 'عرض النتائج'],
    [1, 'عرض مركبة واحدة'],
    [2, 'عرض مركبتين'],
    [3, /^عرض [3٣] مركبات$/],
    [12, /^عرض (12|١٢) مركبة$/],
  ] as const)('Arabic %i', (count, expected) => {
    const message = format('ar', count);
    if (typeof expected === 'string') expect(message).toBe(expected);
    else expect(message).toMatch(expected);
  });
});
