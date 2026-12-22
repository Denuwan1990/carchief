import { describe, expect, it } from 'vitest';

import { isStockId, parseStockId, PRIMARY_DEMO_STOCK_ID, resolveStockId, type StockId } from './stockId';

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

describe('resolveStockId', () => {
  const known = ['STK165047', 'CCD-104233', 'CCD-200001', 'STK200001'] as StockId[];

  it.each([
    ['165047', 'STK165047'],
    [' 165 047 ', 'STK165047'],
    ['104233', 'CCD-104233'],
    ['١٦٥٠٤٧', 'STK165047'],
    ['stk ١٦٥٠٤٧', 'STK165047'],
  ])('reads %j as %s', (input, expected) => {
    expect(resolveStockId(input, known)).toBe(expected);
  });

  it('keeps a complete stock ID, whether or not it is known', () => {
    expect(resolveStockId('ccd 104233', known)).toBe('CCD-104233');
    expect(resolveStockId('CCD-999999', known)).toBe('CCD-999999');
  });

  it.each([
    ['200001', 'two vehicles share the digits'],
    ['999999', 'no vehicle has the digits'],
    ['16504', 'too few digits'],
    ['1650470', 'too many digits'],
    ['Toyota 165047', 'other words are present'],
    ['', 'nothing was typed'],
  ])('does not guess from %j: %s', (input) => {
    expect(resolveStockId(input, known)).toBeNull();
  });
});
