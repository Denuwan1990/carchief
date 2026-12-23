import { afterEach, describe, expect, it, vi } from 'vitest';

import { createSubmissionKeys } from './submissionKeys';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('submission keys', () => {
  it('gives the same random UUID for the same request', () => {
    const keys = createSubmissionKeys();
    const key = keys.keyFor('quote:general', { message: 'Hello', port: 'LKHBA' });
    expect(key).toMatch(uuid);
    expect(keys.keyFor('quote:general', { message: 'Hello', port: 'LKHBA' })).toBe(key);
  });

  it('gives a new key when the request differs, and does not go back to the earlier one', () => {
    const keys = createSubmissionKeys();
    const first = keys.keyFor('quote:general', { message: 'Hello' });
    const second = keys.keyFor('quote:general', { message: 'Hello again' });
    const third = keys.keyFor('quote:general', { message: 'Hello' });
    expect(new Set([first, second, third]).size).toBe(3);
  });

  it('gives a new key after the request is settled, and leaves other drafts alone', () => {
    const keys = createSubmissionKeys();
    const request = { message: 'Hello' };
    const settled = keys.keyFor('quote:STK165047', request);
    const other = keys.keyFor('quote:general', request);
    expect(other).not.toBe(settled);
    keys.settle('quote:STK165047');
    expect(keys.keyFor('quote:STK165047', request)).not.toBe(settled);
    expect(keys.keyFor('quote:general', request)).toBe(other);
  });

  it('knows which draft was sent without a final answer', () => {
    const keys = createSubmissionKeys();
    expect(keys.isPending('quote:general')).toBe(false);
    keys.keyFor('quote:general', { message: 'Hello' });
    expect(keys.isPending('quote:general')).toBe(true);
    expect(keys.isPending('quote:STK165047')).toBe(false);
    keys.settle('quote:general');
    expect(keys.isPending('quote:general')).toBe(false);
  });

  it('works on a page without a secure context, where randomUUID does not exist', () => {
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(createSubmissionKeys().keyFor('quote:general', {})).toMatch(uuid);
  });
});
