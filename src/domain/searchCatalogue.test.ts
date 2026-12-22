import { describe, expect, it } from 'vitest';

import { buildSearchCatalogue, findMake, findModel } from './searchCatalogue';
import type { StockId } from './stockId';
import type { VehicleSummary } from './vehicle';

const vehicle = (overrides: Partial<VehicleSummary> & Pick<VehicleSummary, 'stockId'>): VehicleSummary => ({
  make: 'Toyota',
  model: 'Sienta',
  year: 2021,
  bodyType: 'mpv',
  fuel: 'hybrid',
  transmission: 'cvt',
  mileageKm: 30000,
  price: { kind: 'known', amountUsd: 12000 },
  availability: 'inStock',
  isNewArrival: false,
  stockLocationCountryCode: 'JP',
  ...overrides,
});

const id = (value: string) => value as StockId;

const vehicles = [
  vehicle({ stockId: id('CCD-100001') }),
  vehicle({ stockId: id('CCD-100002') }),
  vehicle({ stockId: id('CCD-100003'), model: 'Hilux', bodyType: 'pickup', price: { kind: 'onRequest' } }),
  vehicle({ stockId: id('STK165047'), make: 'Suzuki', model: 'Swift', bodyType: 'hatchback' }),
  vehicle({
    stockId: id('CCD-100004'),
    make: 'Honda',
    model: 'Fit',
    bodyType: 'hatchback',
    price: { kind: 'discounted', amountUsd: 9000, previousUsd: 9900 },
  }),
];

describe('buildSearchCatalogue', () => {
  const catalogue = buildSearchCatalogue(vehicles);

  it('lists makes alphabetically with vehicle counts', () => {
    expect(catalogue.makes.map((make) => [make.name, make.count])).toEqual([
      ['Honda', 1],
      ['Suzuki', 1],
      ['Toyota', 3],
    ]);
  });

  it('lists each make’s models alphabetically with counts, so same-name units are counted separately', () => {
    expect(findMake(catalogue, 'Toyota')?.models).toEqual([
      { name: 'Hilux', count: 1 },
      { name: 'Sienta', count: 2 },
    ]);
  });

  it('counts body types in a fixed order and leaves out types with no stock', () => {
    expect(catalogue.bodyTypes).toEqual([
      { bodyType: 'hatchback', count: 2 },
      { bodyType: 'mpv', count: 2 },
      { bodyType: 'pickup', count: 1 },
    ]);
  });

  it('keeps comparable prices only, so on-request vehicles never count as zero', () => {
    expect([...catalogue.knownPricesUsd].sort((a, b) => a - b)).toEqual([9000, 12000, 12000, 12000]);
  });

  it('records the stock IDs and the total', () => {
    expect(catalogue.total).toBe(5);
    expect(catalogue.stockIds).toContain('STK165047');
  });

  it('finds makes and models case-insensitively and returns the catalogue spelling', () => {
    expect(findMake(catalogue, 'toyota')?.name).toBe('Toyota');
    expect(findModel(catalogue, 'TOYOTA', 'sienta')).toBe('Sienta');
    expect(findModel(catalogue, 'Honda', 'Sienta')).toBeNull();
    expect(findMake(catalogue, 'Ferrari')).toBeNull();
  });
});

describe('buildSearchCatalogue secondary filters', () => {
  const catalogue = buildSearchCatalogue([
    vehicle({
      stockId: id('CCD-200001'),
      fuel: 'diesel',
      colour: 'white',
      steering: 'left',
      sourceCountryCode: 'AE',
      stockLocationCountryCode: 'AE',
    }),
    vehicle({
      stockId: id('CCD-200002'),
      fuel: 'hybrid',
      colour: 'black',
      steering: 'right',
      sourceCountryCode: 'JP',
    }),
    vehicle({ stockId: id('CCD-200003'), fuel: 'hybrid', transmission: 'manual', sourceCountryCode: 'JP' }),
  ]);

  it('lists only the options in stock, in display order, with counts', () => {
    expect(catalogue.fuels).toEqual([
      { value: 'diesel', count: 1 },
      { value: 'hybrid', count: 2 },
    ]);
    expect(catalogue.transmissions).toEqual([
      { value: 'cvt', count: 2 },
      { value: 'manual', count: 1 },
    ]);
    expect(catalogue.colours).toEqual([
      { value: 'white', count: 1 },
      { value: 'black', count: 1 },
    ]);
    expect(catalogue.steerings).toEqual([
      { value: 'right', count: 1 },
      { value: 'left', count: 1 },
    ]);
  });

  it('keeps source country and stock location apart, ordered by code', () => {
    expect(catalogue.sourceCountries).toEqual([
      { value: 'AE', count: 1 },
      { value: 'JP', count: 2 },
    ]);
    expect(catalogue.stockLocations).toEqual([
      { value: 'AE', count: 1 },
      { value: 'JP', count: 2 },
    ]);
  });
});

describe('buildSearchCatalogue discount bands', () => {
  it('counts reduced prices per band and leaves out empty bands', () => {
    const catalogue = buildSearchCatalogue([
      vehicle({
        stockId: id('CCD-200011'),
        price: { kind: 'discounted', amountUsd: 9600, previousUsd: 10000 },
      }),
      vehicle({
        stockId: id('CCD-200012'),
        price: { kind: 'discounted', amountUsd: 9200, previousUsd: 10000 },
      }),
      vehicle({ stockId: id('CCD-200013'), price: { kind: 'known', amountUsd: 10000 } }),
    ]);
    expect(catalogue.discounts).toEqual([
      { value: 'any', count: 2 },
      { value: 'upTo5', count: 1 },
      { value: 'fiveTo10', count: 1 },
    ]);
  });
});
