import { describe, expect, it } from 'vitest';

import { validateRange, type NumericRange, type RangeBounds } from './ranges';

const years: RangeBounds = { min: 1990, max: 2026 };

describe('validateRange', () => {
  it.each<[string, NumericRange, ReturnType<typeof validateRange>]>([
    ['empty range', { from: null, to: null }, { valid: true }],
    ['only from', { from: 2018, to: null }, { valid: true }],
    ['only to', { from: null, to: 2022 }, { valid: true }],
    ['equal ends', { from: 2020, to: 2020 }, { valid: true }],
    ['ordered', { from: 2018, to: 2022 }, { valid: true }],
    ['inverted', { from: 2022, to: 2018 }, { valid: false, issue: 'inverted', field: 'to' }],
    ['from below minimum', { from: 1980, to: null }, { valid: false, issue: 'belowMinimum', field: 'from' }],
    ['to above maximum', { from: null, to: 2030 }, { valid: false, issue: 'aboveMaximum', field: 'to' }],
    ['to below minimum', { from: null, to: 1980 }, { valid: false, issue: 'belowMinimum', field: 'to' }],
    ['fraction', { from: 2018.5, to: null }, { valid: false, issue: 'notWholeNumber', field: 'from' }],
    [
      'not a number',
      { from: Number.NaN, to: null },
      { valid: false, issue: 'notWholeNumber', field: 'from' },
    ],
  ])('%s', (_name, range, expected) => {
    expect(validateRange(range, years)).toEqual(expected);
  });

  it('works without bounds for open-ended price ranges', () => {
    expect(validateRange({ from: 5000, to: 1000 })).toEqual({ valid: false, issue: 'inverted', field: 'to' });
    expect(validateRange({ from: 1000, to: 5000 })).toEqual({ valid: true });
  });
});
