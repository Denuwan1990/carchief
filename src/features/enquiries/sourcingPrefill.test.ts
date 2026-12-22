import { describe, expect, it } from 'vitest';

import { parseSourcingPrefill } from './sourcingPrefill';

const read = (query: string) => parseSourcingPrefill(new URLSearchParams(query));

describe('parseSourcingPrefill', () => {
  it('reads make, model and a known body type', () => {
    expect(read('make=Nissan&model=X-Trail&body=suv')).toEqual({
      make: 'Nissan',
      model: 'X-Trail',
      bodyType: 'suv',
    });
    expect(read('body=spaceship')).toEqual({ make: undefined, model: undefined, bodyType: undefined });
  });

  it('cuts long text to 60 characters', () => {
    expect(read(`make=${'a'.repeat(80)}`).make).toBe('a'.repeat(60));
  });

  it('removes direction controls, which could show the text in another order', () => {
    expect(read('make=%E2%80%AENissan%E2%81%A9').make).toBe('Nissan');
    expect(read('make=%E2%80%AE').make).toBeUndefined();
  });
});
