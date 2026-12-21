import { describe, expect, it } from 'vitest';

import { restoreStockIds } from './selection';
import type { StockId } from './stockId';

const known = new Set(['CCD-100001', 'CCD-100002', 'CCD-100003', 'CCD-100004', 'STK165047']);
const isKnown = (id: StockId) => known.has(id);

describe('restoreStockIds', () => {
  it('restores known stock IDs in stored order', () => {
    const stored = { version: 1, stockIds: ['CCD-100002', 'STK165047'] };
    expect(restoreStockIds(stored, { isKnown })).toEqual(['CCD-100002', 'STK165047']);
  });

  it.each<[string, unknown]>([
    ['nothing stored', null],
    ['a plain string', 'CCD-100001'],
    ['a bare array without a version', ['CCD-100001']],
    ['an unknown version', { version: 2, stockIds: ['CCD-100001'] }],
    ['stock IDs that are not a list', { version: 1, stockIds: 'CCD-100001' }],
  ])('returns an empty list for %s', (_name, stored) => {
    expect(restoreStockIds(stored, { isKnown })).toEqual([]);
  });

  it('drops values that are not canonical stock IDs, unknown vehicles and duplicates', () => {
    const stored = {
      version: 1,
      stockIds: ['ccd-100001', 'CCD-100001', 42, 'CCD-999999', 'CCD-100001', '<script>', 'CCD-100003'],
    };
    expect(restoreStockIds(stored, { isKnown })).toEqual(['CCD-100001', 'CCD-100003']);
  });

  it('keeps no more than the limit', () => {
    const stored = { version: 1, stockIds: ['CCD-100001', 'CCD-100002', 'CCD-100003', 'CCD-100004'] };
    expect(restoreStockIds(stored, { isKnown, limit: 3 })).toEqual([
      'CCD-100001',
      'CCD-100002',
      'CCD-100003',
    ]);
  });
});
