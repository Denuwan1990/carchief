import { describe, expect, it } from 'vitest';

import { decodeFragment } from './decodeFragment';

describe('decodeFragment', () => {
  it.each([
    ['#main-content', 'main-content'],
    ['#caf%C3%A9', 'café'],
  ])('reads the element id in %s', (hash, id) => {
    expect(decodeFragment(hash)).toBe(id);
  });

  it.each(['#%', '#%E0%A4%A', '#', ''])('ignores "%s", which names no element', (hash) => {
    expect(decodeFragment(hash)).toBeNull();
  });
});
