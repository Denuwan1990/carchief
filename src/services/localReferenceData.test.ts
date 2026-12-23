import { describe, expect, it } from 'vitest';

import { isStockId } from '@/domain';

import { LocalInventorySource } from './LocalInventorySource';
import { localReferenceData } from './localReferenceData';

describe('localReferenceData', () => {
  const data = localReferenceData();

  it('describes the stock that the local inventory searches', async () => {
    const all = await new LocalInventorySource().search({});
    expect(data.catalogue.total).toBe(all.total);
    expect(data.catalogue.stockIds).toEqual(all.items.map((vehicle) => vehicle.stockId));
    expect(data.catalogue.stockIds?.every(isStockId)).toBe(true);
  });

  it('gives a default currency, the destination countries, and ports of those countries only', () => {
    expect(data.currencies[0]?.code).toBe('USD');
    expect(data.countryCodes).toEqual(['LK', 'KE', 'ZA', 'AE', 'BD']);
    expect(data.ports.every((port) => data.countryCodes.includes(port.countryCode))).toBe(true);
  });

  it('says that requests stay in the browser', () => {
    expect(data.requestMode).toBe('local');
  });
});
