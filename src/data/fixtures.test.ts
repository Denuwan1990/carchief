import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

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
import { imageCredits, licensedImageIds } from './imageLicences';
import { heroPhotos } from './photos';
import { demoVehicles } from './vehicles';

const photoFolder = join(import.meta.dirname, 'photos');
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
      if (vehicle.image) expect(licensedImageIds.has(vehicle.image.licenceId ?? '')).toBe(true);
    }
  });

  it('never presents a demonstration photograph as the listed vehicle', () => {
    const photographs = demoVehicles.flatMap((vehicle) => vehicle.image ?? []);
    expect(photographs.map((image) => image.isActualVehicle)).toEqual(photographs.map(() => false));
  });
});

describe('photographs', () => {
  /** The approved photograph of each listing, and the colour it shows. */
  const approved = {
    STK165047: ['suzuki-swift', 'silver'],
    'CCD-104234': ['toyota-corolla-fielder', 'white'],
    'CCD-104312': ['nissan-x-trail', 'white'],
    'CCD-104501': ['toyota-sienta', 'white'],
    'CCD-104804': ['mazda-cx-60', 'red'],
    'CCD-104805': ['honda-fit', 'white'],
    'CCD-104806': ['suzuki-jimny', 'grey'],
  } as const;

  it('are shown for the approved listings only, in the colour of the photograph', () => {
    const shown = Object.fromEntries(
      demoVehicles.flatMap((vehicle) =>
        vehicle.image ? [[vehicle.stockId, [vehicle.image.licenceId, vehicle.colour]]] : [],
      ),
    );
    expect(shown).toEqual(approved);
  });

  it('come in two sizes of AVIF and WebP with the size of the largest file', () => {
    for (const { stockId, image } of demoVehicles) {
      if (!image) continue;
      expect([image.width, image.height], stockId).toEqual([800, 600]);
      expect(image.srcSet, stockId).toMatch(/-400\S*\.webp 400w, \S+-800\S*\.webp 800w$/);
      expect(image.sources?.map((source) => source.type)).toEqual(['image/avif']);
      expect(image.sources?.[0]?.srcSet).toMatch(/-400\S*\.avif 400w, \S+-800\S*\.avif 800w$/);
    }
  });

  it('each have a complete credit, and no credit is left without a photograph', () => {
    const used = demoVehicles.flatMap((vehicle) => (vehicle.image ? [vehicle.image.licenceId] : []));
    expect(imageCredits.map((credit) => credit.id).sort()).toEqual([...used, 'car-carrier'].sort());
    for (const credit of imageCredits) {
      expect(credit.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(credit.licenceUrl).toMatch(/^https:\/\/creativecommons\.org\//);
      expect(credit.author).not.toBe('');
      expect(credit.changes.length).toBeGreaterThan(0);
    }
  });

  it('are light enough for a phone connection', () => {
    const files = readdirSync(photoFolder).filter((file) => /\.(avif|webp)$/.test(file));
    expect(files).toHaveLength(7 * 4 + 3 * 6);
    for (const file of files) {
      const limitKb = file.endsWith('.avif') ? 60 : 90;
      expect(statSync(join(photoFolder, file)).size / 1024, file).toBeLessThan(limitKb);
    }
  });

  it('all have their origin written down beside the files', () => {
    const origins = readFileSync(join(photoFolder, 'LICENCES.md'), 'utf8');
    const names = readdirSync(photoFolder).flatMap((file) => /^(.*)-\d+\.avif$/.exec(file)?.[1] ?? []);
    for (const name of new Set(names)) expect(origins).toContain(`\`${name}\``);
  });

  it('give each hero story its own picture, in three widths of AVIF and WebP', () => {
    expect(Object.keys(heroPhotos)).toEqual(['stock', 'market', 'port']);
    const { stock, market, port } = heroPhotos;
    expect([stock, market, port].map((picture) => picture.licenceId)).toEqual([
      'hero-courtyard',
      'hero-hall',
      'car-carrier',
    ]);
    for (const picture of [stock, market, port]) {
      expect(picture.srcSet).toMatch(/768w, .* 1280w, .* (1920|1956)w$/);
      expect(picture.sources?.map((source) => source.type)).toEqual(['image/avif']);
    }
    // Generated pictures have no photographer or licence to credit, so they are never listed as licensed photographs.
    expect([stock, market].some(({ licenceId = '' }) => licensedImageIds.has(licenceId))).toBe(false);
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

describe('Latest arrivals', () => {
  it('has eight vehicles, so four cards per row fill two rows', () => {
    expect(collections.latestArrivals).toHaveLength(8);
  });

  it('holds only new arrivals that can be ordered', () => {
    for (const id of collections.latestArrivals) {
      expect(byId.get(id), id).toMatchObject({ availability: 'inStock', isNewArrival: true });
    }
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

describe('secondary filter data', () => {
  it('gives every vehicle a colour, steering side and source country', () => {
    for (const vehicle of demoVehicles) {
      expect(vehicle.colour, vehicle.stockId).toBeDefined();
      expect(vehicle.steering, vehicle.stockId).toBeDefined();
      expect(vehicle.sourceCountryCode, vehicle.stockId).toMatch(/^[A-Z]{2}$/);
    }
  });

  it('covers both steering sides and more than one source country and stock location', () => {
    expect(new Set(demoVehicles.map((vehicle) => vehicle.steering))).toEqual(new Set(['right', 'left']));
    expect(new Set(demoVehicles.map((vehicle) => vehicle.sourceCountryCode)).size).toBeGreaterThan(2);
    expect(new Set(demoVehicles.map((vehicle) => vehicle.stockLocationCountryCode)).size).toBeGreaterThan(2);
  });
});
