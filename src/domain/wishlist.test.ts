import { describe, expect, it } from 'vitest';

import type { StockId } from './stockId';
import { toggleSaved } from './wishlist';

const a = 'CCD-104501' as StockId;
const b = 'CCD-104502' as StockId;

describe('toggleSaved', () => {
  it('adds and removes by stock ID only', () => {
    const saved = toggleSaved(new Set(), b);
    expect([...saved]).toEqual([b]);
    expect(saved.has(a)).toBe(false);
    expect([...toggleSaved(saved, b)]).toEqual([]);
  });

  it('returns a new set and leaves the previous one unchanged', () => {
    const previous: ReadonlySet<StockId> = new Set([a]);
    const next = toggleSaved(previous, b);
    expect(next).not.toBe(previous);
    expect([...previous]).toEqual([a]);
  });
});
