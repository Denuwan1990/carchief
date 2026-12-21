import { describe, expect, it } from 'vitest';

import { COMPARE_LIMIT, compareStatusOf, mergeCompare, toggleCompare } from './compare';
import type { StockId } from './stockId';

const id = (value: string) => value as StockId;
const [a, b, c, d] = [id('CCD-100001'), id('CCD-100002'), id('CCD-100003'), id('CCD-100004')];

describe('compare limit', () => {
  it('is three vehicles', () => {
    expect(COMPARE_LIMIT).toBe(3);
  });

  it.each<[string, readonly StockId[], StockId, string, readonly StockId[]]>([
    ['adds to an empty selection', [], a, 'added', [a]],
    ['adds the third vehicle', [a, b], c, 'added', [a, b, c]],
    ['refuses a fourth vehicle', [a, b, c], d, 'limitReached', [a, b, c]],
    ['removes a selected vehicle', [a, b, c], b, 'removed', [a, c]],
    ['removes even at the limit', [a, b, c], a, 'removed', [b, c]],
  ])('%s', (_name, selection, target, outcome, expected) => {
    const result = toggleCompare(selection, target);
    expect(result.outcome).toBe(outcome);
    expect(result.selection).toEqual(expected);
  });

  it('does not mutate the previous selection', () => {
    const selection: readonly StockId[] = Object.freeze([a, b]);
    toggleCompare(selection, c);
    expect(selection).toEqual([a, b]);
  });

  it.each<[readonly StockId[], StockId, string]>([
    [[a], a, 'selected'],
    [[a, b], c, 'available'],
    [[a, b, c], d, 'limitReached'],
  ])('reports the status of %s for %s as %s', (selection, target, status) => {
    expect(compareStatusOf(selection, target)).toBe(status);
  });
});

describe('mergeCompare (undo after clearing)', () => {
  it('restores the cleared selection in its order', () => {
    expect(mergeCompare([], [a, b, c])).toEqual({ selection: [a, b, c], restored: 3 });
  });

  it('keeps vehicles added after clearing, then restores what still fits', () => {
    expect(mergeCompare([d], [a, b, c])).toEqual({ selection: [d, a, b], restored: 2 });
  });

  it('never duplicates a vehicle that was added again', () => {
    expect(mergeCompare([b], [a, b, c])).toEqual({ selection: [b, a, c], restored: 2 });
  });

  it('restores nothing when the comparison is already full', () => {
    expect(mergeCompare([d, a, b], [c])).toEqual({ selection: [d, a, b], restored: 0 });
  });
});
