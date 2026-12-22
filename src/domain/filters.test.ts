import { describe, expect, it } from 'vitest';

import {
  colourOrder,
  discountBands,
  discountPercent,
  fuelOrder,
  matchesDiscount,
  mileageStepsKm,
  steeringOrder,
  transmissionOrder,
} from './filters';
import type { PriceState } from './price';

const known: PriceState = { kind: 'known', amountUsd: 14900 };
const prado: PriceState = { kind: 'discounted', amountUsd: 52800, previousUsd: 55500 };
const jimny: PriceState = { kind: 'discounted', amountUsd: 17900, previousUsd: 18900 };
const deep: PriceState = { kind: 'discounted', amountUsd: 8000, previousUsd: 10000 };
const onRequest: PriceState = { kind: 'onRequest' };

describe('discountPercent', () => {
  it('rounds the saving to one decimal place', () => {
    expect(discountPercent(prado)).toBe(4.9);
    expect(discountPercent(jimny)).toBe(5.3);
  });

  it('is null for a price that is not reduced', () => {
    expect(discountPercent(known)).toBeNull();
    expect(discountPercent(onRequest)).toBeNull();
  });

  it('is null for an invalid reduction, so a bad record never shows as a deal', () => {
    expect(discountPercent({ kind: 'discounted', amountUsd: 100, previousUsd: 90 })).toBeNull();
  });
});

describe('matchesDiscount', () => {
  it('puts every reduced price in the "any" band', () => {
    for (const price of [prado, jimny, deep]) expect(matchesDiscount(price, 'any')).toBe(true);
  });

  it('places reductions in exactly one percentage band', () => {
    expect(discountBands.filter((band) => band !== 'any' && matchesDiscount(prado, band))).toEqual(['upTo5']);
    expect(discountBands.filter((band) => band !== 'any' && matchesDiscount(jimny, band))).toEqual([
      'fiveTo10',
    ]);
    expect(discountBands.filter((band) => band !== 'any' && matchesDiscount(deep, band))).toEqual(['over10']);
  });

  it('never matches a price that is not reduced', () => {
    for (const band of discountBands) {
      expect(matchesDiscount(known, band)).toBe(false);
      expect(matchesDiscount(onRequest, band)).toBe(false);
    }
  });
});

describe('option orders', () => {
  it('lists each option once', () => {
    for (const list of [fuelOrder, transmissionOrder, colourOrder, steeringOrder, discountBands]) {
      expect(new Set(list).size).toBe(list.length);
    }
  });

  it('offers mileage limits in ascending order', () => {
    expect([...mileageStepsKm]).toEqual([10000, 20000, 50000, 100000]);
  });
});
