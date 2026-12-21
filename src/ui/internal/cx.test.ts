import { describe, expect, it } from 'vitest';

import { cx } from './cx';

describe('cx', () => {
  it.each([
    [['a', 'b'], 'a b'],
    [['a', undefined, false, null, ''], 'a'],
    [[undefined], ''],
  ] as const)('joins %j into "%s"', (input, expected) => {
    expect(cx(...input)).toBe(expected);
  });
});
