import { describe, expect, it } from 'vitest';

import { convertFromUsd, type CurrencyDefinition } from './currency';

const usd: CurrencyDefinition = { code: 'USD', ratePerUsd: 1, roundingStep: 100 };
const eur: CurrencyDefinition = { code: 'EUR', ratePerUsd: 0.92, roundingStep: 100 };
const jpy: CurrencyDefinition = { code: 'JPY', ratePerUsd: 150, roundingStep: 10000 };

describe('convertFromUsd', () => {
  it.each<[CurrencyDefinition, number, number]>([
    [usd, 14900, 14900],
    [eur, 14900, 13700],
    [jpy, 14900, 2240000],
    [eur, 50, 100],
    [usd, 0, 0],
  ])('converts %o of %d USD to %d', (currency, amount, expected) => {
    expect(convertFromUsd(amount, currency)).toBe(expected);
  });

  it('never rounds a positive amount down to zero', () => {
    expect(convertFromUsd(1, jpy)).toBe(10000);
  });
});
