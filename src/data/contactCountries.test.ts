import { describe, expect, it } from 'vitest';

import { completeLanguages } from '@/i18n';

import { contactCountries } from './contactCountries';
import { destinationCountries } from './destinations';

const dialCodeOf = (code: string) => contactCountries.find((country) => country.code === code)?.dialCode;

describe('contactCountries', () => {
  it('identifies each country or territory once, by its region code', () => {
    const codes = contactCountries.map((country) => country.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.every((code) => /^[A-Z]{2}$/.test(code))).toBe(true);
  });

  it('covers the international list, not only the delivery destinations', () => {
    expect(contactCountries).toHaveLength(245);
    expect(contactCountries.length).toBeGreaterThan(destinationCountries.length);
    expect(['LK', 'KE', 'ZA', 'AE', 'BD', 'JP', 'DE', 'BR'].map(dialCodeOf)).toEqual([
      '+94',
      '+254',
      '+27',
      '+971',
      '+880',
      '+81',
      '+49',
      '+55',
    ]);
  });

  it('keeps countries that share a calling code separate', () => {
    expect(['US', 'CA', 'JM'].map(dialCodeOf)).toEqual(['+1', '+1', '+1']);
    expect(['GB', 'JE'].map(dialCodeOf)).toEqual(['+44', '+44']);
    expect(['RU', 'KZ'].map(dialCodeOf)).toEqual(['+7', '+7']);
  });

  it('writes calling codes as a plus sign and one to three digits', () => {
    expect(contactCountries.every((country) => /^\+[1-9]\d{0,2}$/.test(country.dialCode))).toBe(true);
  });

  it('has a readable name for every entry in each interface language', () => {
    for (const language of completeLanguages) {
      const names = new Intl.DisplayNames([language], { type: 'region', fallback: 'none' });
      const unnamed = contactCountries.filter(({ code }) => names.of(code) === undefined);
      expect(unnamed, language).toEqual([]);
    }
  });
});
