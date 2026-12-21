import { createIntl } from 'react-intl';
import { describe, expect, it } from 'vitest';

import { COMPARE_LIMIT } from '@/domain';
import { catalogues } from '@/i18n';

import { vehicleMessages } from './messages';

describe('comparison limit message', () => {
  it.each([
    ['en', 'Comparison is full (3 of 3). Remove a vehicle to add another.'],
    ['fr', 'La comparaison est complète (3 sur 3). Retirez un véhicule pour en ajouter un autre.'],
    // The digit shape (3 or ٣) comes from the runtime's locale data.
    ['ar', /^المقارنة ممتلئة \([3٣] من [3٣]\)\. أزل مركبة لإضافة أخرى\.$/],
  ] as const)('formats the limit of three in %s', (locale, expected) => {
    const intl = createIntl({ locale, messages: catalogues[locale] });
    const message = intl.formatMessage(vehicleMessages.compareLimit, { limit: COMPARE_LIMIT });
    if (typeof expected === 'string') expect(message).toBe(expected);
    else expect(message).toMatch(expected);
  });
});
