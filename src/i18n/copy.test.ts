import { describe, expect, it } from 'vitest';

import { catalogues } from './catalogues';

/** The same action keeps the same words wherever it appears (en, fr, ar). */
const sameLabel: Record<string, readonly string[]> = {
  'find a car for me': [
    'nav.findCar',
    'results.findCar',
    'sourcing.action',
    'guide.sourcing',
    'requestPage.sourcingTitle',
  ],
  'request a quote': ['nav.requestQuote', 'hero.requestQuote', 'guide.quote', 'requestPage.quoteTitle'],
  'what a price includes': ['guide.price.title', 'quote.priceIncludes', 'search.priceIncludes', 'why.price'],
};

describe('interface copy', () => {
  for (const [action, keys] of Object.entries(sameLabel)) {
    it.each(['en', 'fr', 'ar'] as const)(`names "${action}" the same way everywhere (%s)`, (language) => {
      const catalogue: Record<string, unknown> = catalogues[language];
      expect(new Set(keys.map((key) => catalogue[key])).size).toBe(1);
    });
  }

  it('writes the sourcing action in sentence case', () => {
    expect(catalogues.en['nav.findCar']).toBe('Find a car for me');
  });
});

describe('French punctuation', () => {
  it('keeps two-part punctuation on the line of the word before it', () => {
    const loose = Object.entries(catalogues.fr).filter(([, text]) => /\S [?!;:»]|« /.test(text));
    expect(loose).toEqual([]);
  });
});
