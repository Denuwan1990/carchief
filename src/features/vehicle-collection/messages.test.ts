import { createIntl } from 'react-intl';
import { describe, expect, it } from 'vitest';

import { COMPARE_LIMIT } from '@/domain';
import { catalogues } from '@/i18n';

import { vehicleMessages } from './messages';

describe('comparison limit message', () => {
  it.each([
    ['en', 'You can compare up to 3 vehicles. Remove one to add another.'],
    ['fr', 'Vous pouvez comparer jusqu’à 3 véhicules. Retirez-en un pour en ajouter un autre.'],
    // Arabic uses the "few" plural form for 3. The digit shape (3 or ٣) comes from the runtime's locale data.
    ['ar', /^يمكنك مقارنة [3٣] مركبات كحد أقصى\. أزل واحدة لإضافة أخرى\.$/],
  ] as const)('formats the limit of three in %s', (locale, expected) => {
    const intl = createIntl({ locale, messages: catalogues[locale] });
    const message = intl.formatMessage(vehicleMessages.compareLimit, { limit: COMPARE_LIMIT });
    if (typeof expected === 'string') expect(message).toBe(expected);
    else expect(message).toMatch(expected);
  });
});
