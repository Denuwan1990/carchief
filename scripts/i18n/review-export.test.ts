import { describe, expect, it } from 'vitest';

import { reviewRows, toCsv } from './review-export.mjs';

describe('translation review export', () => {
  const catalogues = {
    en: { 'a.title': 'Hello, "friend"', 'b.count': '{count, plural, one {# car} other {# cars}}' },
    fr: { 'a.title': 'Bonjour', 'b.count': '{count, plural, one {# voiture} other {# voitures}}' },
    ar: { 'a.title': 'مرحبا', 'b.count': '{count, plural, one {سيارة} other {# سيارة}}' },
  };

  it('marks French and Arabic as machine-assisted and lists the ICU arguments to keep', () => {
    const rows = reviewRows(catalogues);
    expect(rows[0]).toEqual([
      'key',
      'en',
      'fr',
      'fr_status',
      'ar',
      'ar_status',
      'icu_arguments',
      'reviewer_notes',
    ]);
    expect(rows[2]).toEqual([
      'b.count',
      catalogues.en['b.count'],
      catalogues.fr['b.count'],
      'machine-assisted, not reviewed',
      catalogues.ar['b.count'],
      'machine-assisted, not reviewed',
      'count',
      '',
    ]);
  });

  it('quotes cells with commas, quotes or line breaks', () => {
    expect(toCsv([['a,b', 'say "hi"', 'plain']])).toBe('"a,b","say ""hi""",plain\r\n');
  });
});
