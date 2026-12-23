import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StockId } from '@/domain';

const loadFor = async (mode: 'local' | 'http') => {
  vi.resetModules();
  vi.stubEnv('VITE_DATA_SOURCE', mode);
  return import('./services');
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('services by data source', () => {
  it('uses the demonstration data in local mode, ready at once and without the network', async () => {
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    const { createServices, initialReferenceData } = await loadFor('local');
    expect(initialReferenceData?.requestMode).toBe('local');
    const { inventory, referenceData } = createServices();
    await expect(inventory.getByStockId('STK165047' as StockId)).resolves.toMatchObject({ make: 'Suzuki' });
    await expect(referenceData.load()).resolves.toEqual(initialReferenceData);
    expect(network).not.toHaveBeenCalled();
  });

  it('uses the API for everything in HTTP mode, so the request mode always comes from the service in use', async () => {
    const network = vi.fn<(address: string) => Promise<Response>>(() =>
      Promise.reject(new TypeError('offline')),
    );
    vi.stubGlobal('fetch', network);
    const { createServices, initialReferenceData } = await loadFor('http');
    expect(initialReferenceData).toBeNull();
    const { inventory, quote, sourcing, referenceData } = createServices();
    const contact = {
      name: 'A',
      email: 'a@example.com',
      contactCountryCode: null,
      replyBy: 'email',
    } as const;
    const destination = { countryCode: 'LK', portId: 'LKHBA' };
    await Promise.allSettled([
      inventory.listCollection('premium'),
      quote.submit({ stockId: null, destination, contact, message: 'x' }),
      sourcing.submit({ wishes: {}, destination, contact }),
      referenceData.load(),
    ]);
    expect(network.mock.calls.map(([address]) => address)).toEqual([
      '/api/v1/collections/premium',
      '/api/v1/quote-requests',
      '/api/v1/sourcing-requests',
      '/api/v1/reference-data',
    ]);
  });
});
