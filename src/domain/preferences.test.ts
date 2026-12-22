import { describe, expect, it } from 'vitest';

import { restoreDestination } from './preferences';

const options = {
  countries: ['LK', 'KE'],
  ports: [
    { id: 'LKHBA', countryCode: 'LK' },
    { id: 'KEMBA', countryCode: 'KE' },
    { id: 'ZADUR', countryCode: 'ZA' },
  ],
};

describe('restoreDestination', () => {
  it('restores a country with its own port', () => {
    expect(restoreDestination({ countryCode: 'LK', portId: 'LKHBA' }, options)).toEqual({
      countryCode: 'LK',
      portId: 'LKHBA',
    });
  });

  it('restores a country on its own', () => {
    expect(restoreDestination({ countryCode: 'KE', portId: null }, options)).toEqual({
      countryCode: 'KE',
      portId: null,
    });
  });

  it.each([
    ['a port of another country', { countryCode: 'LK', portId: 'KEMBA' }],
    ['a port that is no longer offered', { countryCode: 'LK', portId: 'LKXXX' }],
    ['a port that is not text', { countryCode: 'LK', portId: 7 }],
  ])('keeps the country and drops %s', (_, stored) => {
    expect(restoreDestination(stored, options)).toEqual({ countryCode: 'LK', portId: null });
  });

  it.each([
    ['an unsupported country', { countryCode: 'ZA', portId: 'ZADUR' }],
    ['a port without a country', { countryCode: null, portId: 'LKHBA' }],
    ['text', 'LK'],
    ['a list', ['LK', 'LKHBA']],
    ['nothing', null],
  ])('ignores %s', (_, stored) => {
    expect(restoreDestination(stored, options)).toBeNull();
  });
});
