import { describe, expect, it } from 'vitest';

import {
  deriveVehicleStatus,
  findDuplicateStockIds,
  isStockId,
  PRIMARY_DEMO_STOCK_ID,
  validatePrice,
  vehicleTitle,
} from '@/domain';

import { collections, collectionNames } from './collections';
import { demoCurrencies } from './currencies';
import { destinationCountries, ports } from './destinations';
import { edgeCases } from './edgeCases';
import { licensedImageIds } from './imageLicences';
import { demoVehicles } from './vehicles';

const byId = new Map(demoVehicles.map((vehicle) => [vehicle.stockId, vehicle]));

describe('demonstration vehicles', () => {
  it('has unique, canonical stock IDs', () => {
    expect(findDuplicateStockIds(demoVehicles)).toEqual([]);
    for (const vehicle of demoVehicles) expect(isStockId(vehicle.stockId)).toBe(true);
  });

  it('uses the synthetic CCD- pattern for every vehicle except the primary reference', () => {
    for (const vehicle of demoVehicles) {
      if (vehicle.stockId !== PRIMARY_DEMO_STOCK_ID) expect(vehicle.stockId).toMatch(/^CCD-\d{6}$/);
    }
  });

  it('contains the primary demonstration Suzuki', () => {
    const primary = byId.get(PRIMARY_DEMO_STOCK_ID);
    expect(primary?.make).toBe('Suzuki');
    expect(primary?.price.kind).toBe('known');
    expect(primary?.availability).toBe('inStock');
  });

  it('has only valid prices (never zero)', () => {
    for (const vehicle of demoVehicles) expect(validatePrice(vehicle.price), vehicle.stockId).toEqual([]);
  });

  it('has plausible specifications', () => {
    for (const vehicle of demoVehicles) {
      expect(vehicle.year).toBeGreaterThanOrEqual(2015);
      expect(vehicle.year).toBeLessThanOrEqual(2026);
      expect(vehicle.mileageKm).toBeGreaterThanOrEqual(0);
      expect(vehicle.mileageKm).toBeLessThan(250000);
      if (vehicle.fuel === 'electric') expect(vehicle.engineCc).toBeUndefined();
    }
  });

  it('only references photographs that have a licence record', () => {
    for (const vehicle of demoVehicles) {
      if (vehicle.image) expect(licensedImageIds.has(vehicle.image.licenceId)).toBe(true);
    }
  });
});

describe('edge cases', () => {
  it('covers every documented price and status state', () => {
    expect(byId.get(edgeCases.discounted)?.price.kind).toBe('discounted');
    expect(byId.get(edgeCases.priceOnRequest)?.price.kind).toBe('onRequest');
    expect(deriveVehicleStatus(byId.get(edgeCases.reserved)!)).toBe('reserved');
    expect(deriveVehicleStatus(byId.get(edgeCases.unavailable)!)).toBe('unavailable');
    expect(byId.get(edgeCases.missingPhoto)?.image).toBeUndefined();
  });

  it('has two vehicles with the same display name and different stock IDs', () => {
    const [first, second] = edgeCases.sameDisplayName;
    expect(first).not.toBe(second);
    expect(vehicleTitle(byId.get(first)!)).toBe(vehicleTitle(byId.get(second)!));
  });

  it('has a long title for wrapping and truncation checks', () => {
    expect(vehicleTitle(byId.get(edgeCases.longTitle)!).length).toBeGreaterThan(55);
  });

  it('references existing vehicles only', () => {
    const ids = [
      edgeCases.discounted,
      edgeCases.priceOnRequest,
      edgeCases.reserved,
      edgeCases.unavailable,
      edgeCases.missingPhoto,
      edgeCases.longTitle,
      ...edgeCases.sameDisplayName,
    ];
    for (const id of ids) expect(byId.has(id), id).toBe(true);
  });
});

describe('collections', () => {
  it('lists existing, available vehicles without repeats', () => {
    for (const name of collectionNames) {
      const ids = collections[name];
      expect(new Set(ids).size, name).toBe(ids.length);
      for (const id of ids) expect(byId.has(id), `${name}: ${id}`).toBe(true);
    }
  });

  it('fills each homepage collection with up to four cards per row of content', () => {
    expect(collections.latestArrivals.length).toBeGreaterThanOrEqual(4);
    expect(collections.premium.length).toBeGreaterThanOrEqual(4);
    expect(collections.recommended.length).toBeGreaterThanOrEqual(4);
  });
});

describe('destinations and currencies', () => {
  it('assigns every port to a listed destination country', () => {
    const countries = new Set(destinationCountries.map((country) => country.code));
    for (const port of ports) expect(countries.has(port.countryCode), port.id).toBe(true);
  });

  it('includes Hambantota in Sri Lanka for the primary journey', () => {
    expect(ports).toContainEqual({ id: 'LKHBA', countryCode: 'LK' });
  });

  it('gives every destination country at least one port', () => {
    for (const country of destinationCountries) {
      expect(
        ports.some((port) => port.countryCode === country.code),
        country.code,
      ).toBe(true);
    }
  });

  it('has unique currencies with positive sample rates, USD as the base', () => {
    const codes = demoCurrencies.map((currency) => currency.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(demoCurrencies.find((currency) => currency.code === 'USD')?.ratePerUsd).toBe(1);
    for (const currency of demoCurrencies) {
      expect(currency.ratePerUsd).toBeGreaterThan(0);
      expect(currency.roundingStep).toBeGreaterThan(0);
    }
  });
});
