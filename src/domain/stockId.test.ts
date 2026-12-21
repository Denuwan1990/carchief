import { describe, expect, it } from 'vitest';

import { isStockId, parseStockId, PRIMARY_DEMO_STOCK_ID } from './stockId';

describe('parseStockId', () => {
  it.each([
    ['STK165047', 'STK165047'],
    ['stk165047', 'STK165047'],
    ['  STK165047 ', 'STK165047'],
    ['STK 165047', 'STK165047'],
    ['CCD-104233', 'CCD-104233'],
    ['ccd-104233', 'CCD-104233'],
    ['CCD104233', 'CCD-104233'],
    ['ccd 104233', 'CCD-104233'],
  ])('normalises %j to %s', (input, expected) => {
    expect(parseStockId(input)).toBe(expected);
  });

  it.each([
    [''],
    ['   '],
    ['STK16504'],
    ['STK1650478'],
    ['CCD-10423'],
    ['ABC-104233'],
    ['Toyota Prado'],
    ['STK-165047X'],
    ['١٦٥٠٤٧'],
  ])('rejects %j', (input) => {
    expect(parseStockId(input)).toBeNull();
  });

  it('accepts the primary demonstration reference', () => {
    expect(parseStockId(PRIMARY_DEMO_STOCK_ID)).toBe('STK165047');
  });
});

describe('isStockId', () => {
  it.each([
    ['STK165047', true],
    ['CCD-104233', true],
    ['stk165047', false],
    ['CCD104233', false],
    ['', false],
  ])('treats %j as canonical: %s', (input, expected) => {
    expect(isStockId(input)).toBe(expected);
  });
});
