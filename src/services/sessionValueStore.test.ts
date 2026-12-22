import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createValueStore } from './sessionValueStore';

const key = 'test.currency';
const restore = (value: unknown) => (value === 'USD' || value === 'EUR' ? value : null);
const storage = window.sessionStorage;

beforeEach(() => {
  storage.clear();
});

describe('createValueStore', () => {
  it('writes the value with a version and reads it back', () => {
    const store = createValueStore(storage, { key, restore });
    store.save('EUR');
    expect(JSON.parse(storage.getItem(key) ?? '')).toEqual({ version: 1, value: 'EUR' });
    expect(store.load()).toBe('EUR');
  });

  it('removes the entry when there is no value to keep', () => {
    const store = createValueStore(storage, { key, restore });
    store.save('EUR');
    store.save(null);
    expect(storage.getItem(key)).toBeNull();
  });

  it.each([
    ['nothing stored', null],
    ['corrupted text', '{not json'],
    ['a value without a version', '"EUR"'],
    ['another version', '{"version":2,"value":"EUR"}'],
    ['an unsupported value', '{"version":1,"value":"XYZ"}'],
    ['null', 'null'],
  ])('gives no value for %s', (_, text) => {
    if (text !== null) storage.setItem(key, text);
    expect(createValueStore(storage, { key, restore }).load()).toBeNull();
  });

  it('works without storage and never throws when storage is blocked or full', () => {
    const none = createValueStore(null, { key, restore });
    none.save('EUR');
    expect(none.load()).toBeNull();

    const blocked = {
      getItem: vi.fn(() => {
        throw new DOMException('blocked', 'SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new DOMException('full', 'QuotaExceededError');
      }),
      removeItem: vi.fn(() => {
        throw new DOMException('blocked', 'SecurityError');
      }),
    } as unknown as Storage;
    const store = createValueStore(blocked, { key, restore });
    expect(() => {
      store.save('EUR');
      store.save(null);
    }).not.toThrow();
    expect(store.load()).toBeNull();
  });
});
