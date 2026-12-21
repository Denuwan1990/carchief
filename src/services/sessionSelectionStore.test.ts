import { describe, expect, it, vi } from 'vitest';

import type { StockId } from '@/domain';

import { createStockIdStore, readSessionStorage } from './sessionSelectionStore';

const known = new Set(['CCD-100001', 'CCD-100002', 'CCD-100003', 'CCD-100004']);
const options = { key: 'test.compare', isKnown: (id: StockId) => known.has(id), limit: 3 };

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => {
      data.clear();
    },
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('createStockIdStore', () => {
  it('writes stock IDs only, with a version, and reads them back', () => {
    const storage = memoryStorage();
    const store = createStockIdStore(storage, options);
    store.save(['CCD-100002', 'CCD-100001'] as StockId[]);
    expect(JSON.parse(storage.getItem('test.compare') ?? '')).toEqual({
      version: 1,
      stockIds: ['CCD-100002', 'CCD-100001'],
    });
    expect(store.load()).toEqual(['CCD-100002', 'CCD-100001']);
  });

  it('removes the entry when the list becomes empty', () => {
    const storage = memoryStorage({ 'test.compare': '{"version":1,"stockIds":["CCD-100001"]}' });
    createStockIdStore(storage, options).save([]);
    expect(storage.getItem('test.compare')).toBeNull();
  });

  it('restores only valid, known vehicles within the limit', () => {
    const storage = memoryStorage({
      'test.compare': JSON.stringify({
        version: 1,
        stockIds: ['CCD-999999', 'CCD-100001', 'CCD-100001', 'CCD-100002', 'CCD-100003', 'CCD-100004'],
      }),
    });
    expect(createStockIdStore(storage, options).load()).toEqual(['CCD-100001', 'CCD-100002', 'CCD-100003']);
  });

  it('treats corrupted text as nothing stored', () => {
    const storage = memoryStorage({ 'test.compare': '{not json' });
    expect(createStockIdStore(storage, options).load()).toEqual([]);
  });

  it('keeps working when storage refuses to read or write', () => {
    const storage = memoryStorage();
    vi.spyOn(storage, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const store = createStockIdStore(storage, options);
    expect(store.load()).toEqual([]);
    expect(() => {
      store.save(['CCD-100001'] as StockId[]);
    }).not.toThrow();
  });

  it('does nothing without storage', () => {
    const store = createStockIdStore(null, options);
    expect(store.load()).toEqual([]);
    expect(() => {
      store.save(['CCD-100001'] as StockId[]);
    }).not.toThrow();
  });
});

describe('readSessionStorage', () => {
  it('returns the session storage when the browser allows it', () => {
    expect(readSessionStorage()).toBe(window.sessionStorage);
  });

  it('returns null when the browser blocks access', () => {
    const spy = vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(readSessionStorage()).toBeNull();
    spy.mockRestore();
  });
});
