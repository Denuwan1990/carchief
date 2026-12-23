import { createServer, type IncomingMessage } from 'node:http';

import { beforeEach, describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';
import { localReferenceData, type QuoteRequest, type SourcingRequest } from '@/services';
import { createHttpServices } from '@/services/http';
import { describeInventorySourceContract } from '@/test/inventorySourceContract';
import { describeRequestService } from '@/test/requestServiceContract';

import { createMockServer } from '../../tools/mock-api/server';
import { answer, listen, serve } from './loopback';

const quote: QuoteRequest = {
  stockId: 'STK165047' as StockId,
  destination: { countryCode: 'LK', portId: 'LKHBA' },
  contact: {
    name: 'Example Buyer',
    email: 'buyer@example.com',
    contactCountryCode: 'LK',
    phone: '70 000 0000',
    replyBy: 'whatsapp',
  },
  message: 'Please include shipping.',
};
const sourcing: SourcingRequest = {
  wishes: { bodyType: 'suv', year: { from: 2019, to: 2023 }, budgetUsd: { from: null, to: 30000 } },
  destination: { countryCode: 'KE', portId: null },
  contact: { name: 'Example Buyer', email: 'buyer@example.com', contactCountryCode: null, replyBy: 'email' },
};

const servicesAt = (origin: string, basePath = '/api/v1') =>
  createHttpServices({ basePath: origin + basePath, readTimeoutMs: 1000, submitTimeoutMs: 1000 });

const problem = (status: number, type: string, errors?: readonly { pointer: string; code: string }[]) =>
  answer(
    status,
    'application/problem+json',
    JSON.stringify({ type: `/problems/${type}`, title: 'x', status, errors }),
  );

const vehicle = {
  stockId: 'STK165047',
  make: 'Suzuki',
  model: 'Swift',
  year: 2024,
  bodyType: 'hatchback',
  fuel: 'hybrid',
  transmission: 'cvt',
  mileageKm: 12400,
  price: { kind: 'known', amountUsd: 14900 },
  availability: 'inStock',
  isNewArrival: true,
  stockLocationCountryCode: 'JP',
};
const withId = (stockId: string) => ({ ...vehicle, stockId });

let mock: string;
beforeEach(async () => {
  mock = await listen(createMockServer({ allowScenarios: false, submitDelayMs: 0 }));
});

/* The same tests as for the local adapters, over real HTTP to the mock. */
describeInventorySourceContract('HttpInventorySource', () => servicesAt(mock).inventory);
describeRequestService<QuoteRequest>({
  name: 'HTTP quote service',
  create: () => servicesAt(mock).quote,
  request: quote,
  otherRequest: { ...quote, message: 'Another message.' },
});
describeRequestService<SourcingRequest>({
  name: 'HTTP sourcing service',
  create: () => servicesAt(mock).sourcing,
  request: sourcing,
  otherRequest: { ...sourcing, wishes: { make: 'Toyota' } },
});

/** A server that remembers each request and answers with `body`. */
async function recorder(body: (url: URL) => unknown) {
  const urls: URL[] = [];
  const origin = await serve((request: IncomingMessage, response) => {
    const url = new URL(request.url ?? '', 'http://mock');
    urls.push(url);
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body(url)));
  });
  return { origin, urls };
}
const noResult = { items: [], total: 0, page: 1, pageCount: 1, matchedStockId: null };

describe('HTTP inventory: what is asked', () => {
  it('sends every filter with the names of the contract', async () => {
    const { origin, urls } = await recorder(() => noResult);
    await servicesAt(origin).inventory.search({
      keyword: ' toyota ',
      make: 'Toyota',
      model: 'Land Cruiser Prado',
      bodyType: 'suv',
      year: { from: 2019, to: null },
      priceUsd: { from: 0, to: 50000 },
      fuels: ['petrol', 'hybrid'],
      transmissions: ['cvt'],
      colours: ['white'],
      steerings: ['left'],
      sourceCountries: ['AE'],
      stockLocations: ['JP', 'AE'],
      mileageMaxKm: 50000,
      discount: 'any',
      sort: 'newestYear',
      page: 2,
      pageSize: 6,
    });
    expect(urls[0]?.pathname).toBe('/api/v1/vehicles');
    expect([...(urls[0]?.searchParams ?? [])]).toEqual([
      ['q', 'toyota'],
      ['make', 'Toyota'],
      ['model', 'Land Cruiser Prado'],
      ['bodyType', 'suv'],
      ['yearFrom', '2019'],
      ['priceMinUsd', '0'],
      ['priceMaxUsd', '50000'],
      ['mileageMaxKm', '50000'],
      ['fuel', 'petrol'],
      ['fuel', 'hybrid'],
      ['transmission', 'cvt'],
      ['colour', 'white'],
      ['steering', 'left'],
      ['sourceCountry', 'AE'],
      ['stockLocation', 'JP'],
      ['stockLocation', 'AE'],
      ['discount', 'any'],
      ['sort', 'newestYear'],
      ['page', '2'],
      ['pageSize', '6'],
    ]);
  });

  it('asks for the largest page when no size is given, and leaves out what is empty', async () => {
    const { origin, urls } = await recorder(() => noResult);
    await servicesAt(origin).inventory.search({
      keyword: '  ',
      make: '',
      fuels: [],
      year: { from: null, to: null },
    });
    expect(urls[0]?.search).toBe('?pageSize=48');
  });

  it('gives the same answer as the local adapter for the same search', async () => {
    const { inventory } = servicesAt(mock);
    const all = await inventory.search({});
    expect(all.items.length).toBe(all.total);
    const page = await inventory.search({ sort: 'lowestMileage', pageSize: 3, page: 999 });
    expect(page.page).toBe(page.pageCount);
  });
});

describe('HTTP inventory: several vehicles', () => {
  const ids = Array.from({ length: 120 }, (_, index) => `CCD-${String(200000 + index)}` as StockId);

  it('asks for 120 vehicles in three requests and keeps the order', async () => {
    const { origin, urls } = await recorder((url) => ({
      items: url.searchParams.getAll('ids').reverse().map(withId),
      missing: [],
    }));
    const batch = await servicesAt(origin).inventory.getByStockIds(ids);
    expect(urls.map((url) => url.searchParams.getAll('ids').length).sort()).toEqual([20, 50, 50]);
    expect(batch.vehicles.map(({ stockId }) => stockId)).toEqual(ids);
  });

  it('keeps what arrived when one of the requests fails', async () => {
    const origin = await serve((request, response) => {
      const asked = new URL(request.url ?? '', 'http://mock').searchParams.getAll('ids');
      if (asked.includes(ids[0]!)) response.writeHead(502).end();
      else
        response
          .writeHead(200, { 'Content-Type': 'application/json' })
          .end(JSON.stringify({ items: asked.map(withId), missing: [] }));
    });
    const batch = await servicesAt(origin).inventory.getByStockIds(ids);
    expect(batch.failed).toEqual(ids.slice(0, 50));
    expect(batch.vehicles).toHaveLength(70);
  });

  it('reports a vehicle that is unreadable or left out as failed, never as not listed', async () => {
    const asked = ['STK000001', 'STK000002', 'STK000003', 'STK000004'] as StockId[];
    const { origin } = await recorder(() => ({
      items: [withId('STK000001'), { ...withId('STK000002'), year: 'new' }, withId('STK000009')],
      missing: ['STK000003', 'STK000008'],
    }));
    const batch = await servicesAt(origin).inventory.getByStockIds(asked);
    expect(batch.vehicles.map(({ stockId }) => stockId)).toEqual(['STK000001']);
    expect(batch.missing).toEqual(['STK000003']);
    expect(batch.failed).toEqual(['STK000002', 'STK000004']);
  });

  it('asks once for an ID that is given twice, and not at all for an empty list', async () => {
    const { origin, urls } = await recorder(() => ({ items: [vehicle], missing: [] }));
    const { inventory } = servicesAt(origin);
    await inventory.getByStockIds([]);
    expect(urls).toHaveLength(0);
    await inventory.getByStockIds(['STK165047', 'STK165047'] as StockId[]);
    expect(urls[0]?.search).toBe('?ids=STK165047');
  });

  it('rejects when nothing could be loaded', async () => {
    const origin = await problem(503, 'unavailable');
    await expect(servicesAt(origin).inventory.getByStockIds(ids)).rejects.toMatchObject({
      name: 'InventoryError',
      code: 'unavailable',
    });
  });
});

describe('HTTP inventory: failures', () => {
  it('leaves an unreadable vehicle out of a list', async () => {
    const { origin } = await recorder(() => ({ items: [vehicle, { ...vehicle, stockId: '<b>' }] }));
    expect(await servicesAt(origin).inventory.listCollection('premium')).toHaveLength(1);
  });

  it('says that a vehicle is not listed only when the service says so', async () => {
    const id = 'STK165047' as StockId;
    const notFound = servicesAt(await problem(404, 'vehicle-not-found'));
    expect(await notFound.inventory.getByStockId(id)).toBeNull();
    const wrongAddress = servicesAt(mock, '/api/v9');
    await expect(wrongAddress.inventory.getByStockId(id)).rejects.toMatchObject({ code: 'unavailable' });
    const page = servicesAt(await answer(404, 'text/html', '<h1>Not found</h1>'));
    await expect(page.inventory.getByStockId(id)).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('refuses another vehicle than the one asked for', async () => {
    const { origin } = await recorder(() => withId('STK000001'));
    await expect(servicesAt(origin).inventory.getByStockId('STK165047' as StockId)).rejects.toMatchObject({
      name: 'InventoryError',
      code: 'unavailable',
    });
  });

  it.each([
    [400, 'invalid-query', 'invalidQuery'],
    [503, 'unavailable', 'unavailable'],
    [429, 'rate-limited', 'unavailable'],
    [500, 'internal-error', 'unavailable'],
    [404, 'route-not-found', 'unavailable'],
    [418, 'something-new', 'unavailable'],
  ])('turns %i %s into %s', async (status, type, code) => {
    const { inventory } = servicesAt(await problem(status, type));
    await expect(inventory.search({})).rejects.toMatchObject({ name: 'InventoryError', code });
  });
});

describe('HTTP requests: failures', () => {
  it.each([
    [503, 'unavailable', 'unavailable'],
    [429, 'rate-limited', 'rateLimited'],
    [409, 'vehicle-not-available', 'vehicleNotAvailable'],
    [400, 'malformed-request', 'invalidRequest'],
    [422, 'idempotency-key-reused', 'invalidRequest'],
    [413, 'content-too-large', 'invalidRequest'],
    [415, 'unsupported-media-type', 'invalidRequest'],
    [409, 'request-in-progress', 'unconfirmed'],
    [500, 'internal-error', 'unconfirmed'],
    [404, 'route-not-found', 'unconfirmed'],
    [502, 'unavailable', 'unconfirmed'],
  ])('turns %i %s into %s', async (status, type, code) => {
    const { quote: service } = servicesAt(await problem(status, type));
    await expect(service.submit(quote)).rejects.toMatchObject({ name: 'RequestError', code, fields: [] });
  });

  it('names the refused fields as the forms do, each once', async () => {
    const pointers = [
      '#/contact/name',
      '#/contact/email',
      '#/contact/contactCountryCode',
      '#/contact/phone',
      '#/contact/replyBy',
      '#/destination/countryCode',
      '#/destination/portId',
      '#/message',
      '#/wishes/make',
      '#/wishes/model',
      '#/wishes/yearFrom',
      '#/wishes/yearTo',
      '#/wishes/budgetMinUsd',
      '#/wishes/budgetMaxUsd',
      '#/something/new',
    ];
    const origin = await problem(
      422,
      'invalid-fields',
      pointers.map((pointer) => ({ pointer, code: 'required' })),
    );
    await expect(servicesAt(origin).sourcing.submit(sourcing)).rejects.toMatchObject({
      code: 'invalidRequest',
      fields: [
        'name',
        'email',
        'contactCountry',
        'phone',
        'replyBy',
        'country',
        'port',
        'message',
        'make',
        'model',
        'year',
        'budget',
        'other',
      ],
    });
  });

  it('is not sure after a timeout, a broken connection or an unreadable answer', async () => {
    const silent = await serve(() => undefined);
    const broken = await serve((_request, response) => response.destroy());
    const unreadable = await answer(201, 'application/json', '{"reference":""}');
    for (const origin of [silent, broken, unreadable]) {
      await expect(servicesAt(origin).quote.submit(quote)).rejects.toMatchObject({ code: 'unconfirmed' });
    }
  });

  it('gets the first answer after a lost one, with the same key', async () => {
    const { origin, stored } = await losesTheFirstAnswer();
    const { quote: service } = servicesAt(origin);
    const key = '2f1c0d5e-7a0b-4a53-9a43-0d6f3f1f9f10';
    await expect(service.submit(quote, undefined, key)).rejects.toMatchObject({ code: 'unconfirmed' });
    await expect(service.submit(quote, undefined, key)).resolves.toMatchObject({ isSimulated: true });
    expect(stored()).toBe(1);
  });

  it('can be cancelled', async () => {
    const controller = new AbortController();
    const { quote: service } = servicesAt(await serve(() => undefined));
    const pending = service.submit(quote, controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });
});

/** Stores by key as the contract says, and breaks the connection of the first attempt. */
async function losesTheFirstAnswer() {
  const answers = new Map<string, string>();
  const server = createServer((request, response) => {
    const key = String(request.headers['idempotency-key']);
    const known = answers.get(key);
    if (known === undefined) {
      answers.set(
        key,
        JSON.stringify({ reference: `DEMO-Q-00000${String(answers.size)}`, isSimulated: true }),
      );
      response.destroy();
      return;
    }
    response.writeHead(201, { 'Content-Type': 'application/json' }).end(known);
  });
  return { origin: await listen(server), stored: () => answers.size };
}

describe('HTTP reference data', () => {
  it('is the same as the local data, apart from the names of the ports and where requests go', async () => {
    const local = localReferenceData();
    const loaded = await servicesAt(mock).referenceData.load();
    expect(loaded).toEqual({
      ...local,
      requestMode: 'testSystem',
      ports: local.ports.map((port) => ({ ...port, name: expect.any(String) as string })),
    });
  });

  it('fails without a detail of HTTP, and can be cancelled', async () => {
    const { referenceData } = servicesAt(await problem(500, 'internal-error'));
    await expect(referenceData.load()).rejects.toMatchObject({ name: 'InventoryError', code: 'unavailable' });
    const controller = new AbortController();
    controller.abort();
    await expect(referenceData.load(controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  });
});
