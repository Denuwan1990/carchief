import { describe, expect, it } from 'vitest';

import type { StockId } from './stockId';
import {
  deriveVehicleStatus,
  findDuplicateStockIds,
  latestVehicleYear,
  vehicleTitle,
  type VehicleSummary,
} from './vehicle';

const base: VehicleSummary = {
  stockId: 'CCD-104501' as StockId,
  make: 'Toyota',
  model: 'Sienta',
  variant: 'G',
  year: 2021,
  bodyType: 'mpv',
  fuel: 'hybrid',
  transmission: 'cvt',
  mileageKm: 41200,
  engineCc: 1496,
  price: { kind: 'known', amountUsd: 13900 },
  availability: 'inStock',
  isNewArrival: false,
  stockLocationCountryCode: 'JP',
};

describe('vehicleTitle', () => {
  it('joins year, make, model and variant', () => {
    expect(vehicleTitle(base)).toBe('2021 Toyota Sienta G');
  });

  it('omits a missing variant', () => {
    expect(vehicleTitle({ year: 2021, make: 'Toyota', model: 'Sienta' })).toBe('2021 Toyota Sienta');
  });
});

describe('deriveVehicleStatus', () => {
  it.each<[string, Partial<VehicleSummary>, string]>([
    ['in stock', {}, 'inStock'],
    ['new arrival', { isNewArrival: true }, 'newArrival'],
    [
      'reduced price',
      { price: { kind: 'discounted', amountUsd: 12900, previousUsd: 13900 } },
      'priceReduced',
    ],
    [
      'reserved wins over reduced and new',
      {
        availability: 'reserved',
        isNewArrival: true,
        price: { kind: 'discounted', amountUsd: 12900, previousUsd: 13900 },
      },
      'reserved',
    ],
    ['unavailable wins over everything', { availability: 'unavailable', isNewArrival: true }, 'unavailable'],
    [
      'reduced wins over new arrival',
      { isNewArrival: true, price: { kind: 'discounted', amountUsd: 1, previousUsd: 2 } },
      'priceReduced',
    ],
  ])('%s', (_name, overrides, expected) => {
    expect(deriveVehicleStatus({ ...base, ...overrides })).toBe(expected);
  });
});

describe('findDuplicateStockIds', () => {
  it('allows the same display name with different stock IDs', () => {
    const twin = { ...base, stockId: 'CCD-104502' as StockId };
    expect(vehicleTitle(twin)).toBe(vehicleTitle(base));
    expect(findDuplicateStockIds([base, twin])).toEqual([]);
  });

  it('reports a repeated stock ID once', () => {
    expect(findDuplicateStockIds([base, base, base])).toEqual(['CCD-104501']);
  });
});

describe('latestVehicleYear', () => {
  it.each([
    [new Date(2026, 11, 31, 12), 2027],
    [new Date(2027, 0, 1, 12), 2028],
  ])('on %s is %i, because the next model year is sold early', (today, expected) => {
    expect(latestVehicleYear(today)).toBe(expected);
  });
});
