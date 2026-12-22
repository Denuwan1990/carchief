import { describe, expect, it } from 'vitest';

import { countDigits, parseWholeNumber } from './digits';

describe('parseWholeNumber', () => {
  it('reads plain digits, trims spaces and returns null for empty text', () => {
    expect(parseWholeNumber(' 15000 ')).toBe(15000);
    expect(parseWholeNumber('0')).toBe(0);
    expect(parseWholeNumber('   ')).toBeNull();
  });

  it.each([
    ['15,000', 15000],
    ['1,250,000', 1250000],
    ['15 000', 15000],
    ['15\u202F000', 15000],
    ['15\u00A0000', 15000],
    ['15.000', 15000],
    ["15'000", 15000],
    ['1,50,000', 150000],
  ])('reads a number with thousands separators: %s', (text, expected) => {
    expect(parseWholeNumber(text)).toBe(expected);
  });

  it.each([
    ['١٥٠٠٠', 15000],
    ['١٥٬٠٠٠', 15000],
    ['۱۵۰۰۰', 15000],
    ['২০২১', 2021],
    ['२०२१', 2021],
  ])('reads digits typed on a local keyboard: %s', (text, expected) => {
    expect(parseWholeNumber(text)).toBe(expected);
  });

  it.each(['15.5', '15,00', '1,5000', '15,000.50', '-15', '15k', 'USD 15000', ',000', '15,000 000'])(
    'does not guess at %s',
    (text) => {
      expect(parseWholeNumber(text)).toBeNaN();
    },
  );
});

describe('countDigits', () => {
  it('counts the digits of any script and nothing else', () => {
    expect(countDigits('0712 345-678')).toBe(10);
    expect(countDigits('٠٧٧١٢٣٤٥٦٧')).toBe(10);
    expect(countDigits('no digits')).toBe(0);
  });
});
