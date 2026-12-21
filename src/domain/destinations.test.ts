import { describe, expect, it } from 'vitest';

import {
  changeDestinationCountry,
  choosePort,
  isPortCompatible,
  type DestinationSelection,
  type Port,
} from './destinations';

const ports: readonly Port[] = [
  { id: 'LKCMB', countryCode: 'LK' },
  { id: 'LKHBA', countryCode: 'LK' },
  { id: 'KEMBA', countryCode: 'KE' },
];

describe('isPortCompatible', () => {
  it.each([
    ['LKHBA', 'LK', true],
    ['LKCMB', 'LK', true],
    ['KEMBA', 'LK', false],
    ['XXXXX', 'LK', false],
  ])('port %s with country %s is %s', (port, country, expected) => {
    expect(isPortCompatible(port, country, ports)).toBe(expected);
  });
});

describe('changeDestinationCountry', () => {
  it.each<[string, DestinationSelection, string | null, DestinationSelection, boolean]>([
    [
      'keeps a port that belongs to the new country',
      { countryCode: 'LK', portId: 'LKHBA' },
      'LK',
      { countryCode: 'LK', portId: 'LKHBA' },
      false,
    ],
    [
      'clears a port from another country',
      { countryCode: 'LK', portId: 'LKHBA' },
      'KE',
      { countryCode: 'KE', portId: null },
      true,
    ],
    [
      'clears the port when the country is cleared',
      { countryCode: 'LK', portId: 'LKHBA' },
      null,
      { countryCode: null, portId: null },
      true,
    ],
    [
      'sets a country with no port yet',
      { countryCode: null, portId: null },
      'KE',
      { countryCode: 'KE', portId: null },
      false,
    ],
  ])('%s', (_name, current, country, expected, cleared) => {
    const result = changeDestinationCountry(current, country, ports);
    expect(result.selection).toEqual(expected);
    expect(result.portCleared).toBe(cleared);
  });
});

describe('choosePort', () => {
  it('sets the country from the chosen port', () => {
    expect(choosePort({ countryCode: null, portId: null }, 'LKHBA', ports)).toEqual({
      countryCode: 'LK',
      portId: 'LKHBA',
    });
  });

  it('returns null for an unknown port', () => {
    expect(choosePort({ countryCode: 'LK', portId: null }, 'XXXXX', ports)).toBeNull();
  });
});
