import { describe, expect, it } from 'vitest';

import { comparePriceAscending, toDisplayPrice, validatePrice, type PriceState } from './price';

const identity = (amount: number) => amount;

describe('validatePrice', () => {
  it.each<[string, PriceState, readonly string[]]>([
    ['known positive whole amount', { kind: 'known', amountUsd: 14900 }, []],
    ['known zero', { kind: 'known', amountUsd: 0 }, ['nonPositiveAmount']],
    ['known negative', { kind: 'known', amountUsd: -1 }, ['nonPositiveAmount']],
    ['known fraction', { kind: 'known', amountUsd: 10.5 }, ['nonWholeAmount']],
    ['discounted valid', { kind: 'discounted', amountUsd: 52800, previousUsd: 55500 }, []],
    [
      'discounted previous not higher',
      { kind: 'discounted', amountUsd: 52800, previousUsd: 52800 },
      ['previousNotHigher'],
    ],
    ['discounted zero', { kind: 'discounted', amountUsd: 0, previousUsd: 100 }, ['nonPositiveAmount']],
    ['on request', { kind: 'onRequest' }, []],
    ['unknown', { kind: 'unknown' }, []],
  ])('%s', (_name, price, issues) => {
    expect(validatePrice(price)).toEqual(issues);
  });
});

describe('toDisplayPrice', () => {
  it('shows a known price as an amount', () => {
    expect(toDisplayPrice({ kind: 'known', amountUsd: 14900 }, identity)).toEqual({
      kind: 'amount',
      amount: 14900,
    });
  });

  it('shows a discount with the previous amount and the saving', () => {
    expect(toDisplayPrice({ kind: 'discounted', amountUsd: 52800, previousUsd: 55500 }, identity)).toEqual({
      kind: 'discounted',
      amount: 52800,
      previous: 55500,
      saving: 2700,
    });
  });

  it('converts through the supplied converter', () => {
    expect(toDisplayPrice({ kind: 'known', amountUsd: 100 }, (usd) => usd * 150)).toEqual({
      kind: 'amount',
      amount: 15000,
    });
  });

  it.each<[string, PriceState, string]>([
    ['price on request', { kind: 'onRequest' }, 'onRequest'],
    ['unknown price', { kind: 'unknown' }, 'unavailable'],
    ['invalid zero amount', { kind: 'known', amountUsd: 0 }, 'unavailable'],
    ['invalid discount', { kind: 'discounted', amountUsd: 500, previousUsd: 400 }, 'unavailable'],
  ])('never shows a number for %s', (_name, price, kind) => {
    const display = toDisplayPrice(price, identity);
    expect(display.kind).toBe(kind);
    expect(display).not.toHaveProperty('amount');
  });

  it('never shows zero when conversion rounds a real price to nothing', () => {
    expect(toDisplayPrice({ kind: 'known', amountUsd: 1 }, () => 0).kind).toBe('unavailable');
  });

  it('shows a discount as a plain amount when conversion rounding removes the saving', () => {
    expect(
      toDisplayPrice(
        { kind: 'discounted', amountUsd: 1000, previousUsd: 1010 },
        (usd) => Math.round(usd / 100) * 100,
      ),
    ).toEqual({ kind: 'amount', amount: 1000 });
  });
});

describe('comparePriceAscending', () => {
  it('orders priced vehicles by amount and puts on-request and unknown prices last', () => {
    const prices: PriceState[] = [
      { kind: 'onRequest' },
      { kind: 'known', amountUsd: 30000 },
      { kind: 'unknown' },
      { kind: 'discounted', amountUsd: 12000, previousUsd: 15000 },
      { kind: 'known', amountUsd: 14900 },
    ];
    expect([...prices].sort(comparePriceAscending).map((price) => price.kind)).toEqual([
      'discounted',
      'known',
      'known',
      'onRequest',
      'unknown',
    ]);
  });
});
