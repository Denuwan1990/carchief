import { inspect } from 'node:util';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RequestStore } from '../../tools/mock-api/requestStore';
import { createMockServer, startMockServer, type MockServerOptions } from '../../tools/mock-api/server';
import { listen } from './loopback';
import { rawRequest } from './rawRequest';

const key = '2f1c0d5e-7a0b-4a53-9a43-0d6f3f1f9f10';
const otherKey = '7b9e1f52-3c6d-4e0f-8a21-5d4c3b2a1f00';

const quote = {
  stockId: 'STK165047',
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
const sourcing = {
  wishes: { bodyType: 'suv', yearFrom: 2019, yearTo: 2023, budgetMaxUsd: 30000 },
  destination: { countryCode: 'KE' },
  contact: { name: 'Example Buyer', email: 'buyer@example.com', replyBy: 'email' },
};

const start = (options: Partial<MockServerOptions> = {}) =>
  listen(createMockServer({ allowScenarios: false, submitDelayMs: 0, ...options }));

const get = (origin: string, path: string, headers: Record<string, string> = {}) =>
  rawRequest(origin, `/api/v1${path}`, { headers });

const post = (origin: string, path: string, body: unknown, headers: Record<string, string> = {}) =>
  rawRequest(origin, `/api/v1${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const json = (answer: { readonly text: string }) => JSON.parse(answer.text) as Record<string, unknown>;

/** The status, the type and the refused fields: everything a client may act on. */
const problem = (answer: Awaited<ReturnType<typeof rawRequest>>) => {
  expect(answer.headers['content-type']).toBe('application/problem+json');
  expect(answer.headers['cache-control']).toBe('no-store');
  const body = json(answer);
  expect(body.status).toBe(answer.status);
  return {
    status: answer.status,
    type: body.type,
    ...(body.errors === undefined ? {} : { errors: body.errors }),
  };
};

describe('mock server: who may use it', () => {
  it('listens on the loopback address only', async () => {
    const { server, url } = await startMockServer({ port: 0, allowScenarios: false });
    try {
      expect(server.address()).toMatchObject({ address: '127.0.0.1' });
      expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    } finally {
      server.close();
      server.closeAllConnections();
    }
  });

  it.each(['evil.example', 'evil.example:8787', '127.0.0.1', '127.0.0.1:1', 'localhost.evil.example:8787'])(
    'refuses the Host "%s", so a page cannot reach it through its own domain name',
    async (host) => {
      const answer = await get(await start(), '/reference-data', { Host: host });
      expect(problem(answer)).toEqual({ status: 403, type: '/problems/forbidden' });
    },
  );

  it('accepts localhost with its own port', async () => {
    const origin = await start();
    const answer = await get(origin, '/reference-data', { Host: `localhost:${new URL(origin).port}` });
    expect(answer.status).toBe(200);
  });

  it('gives no other site access: no CORS header, and a preflight is refused', async () => {
    const origin = await start();
    const headers = { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' };
    const answers = await Promise.all([
      get(origin, '/reference-data', headers),
      post(origin, '/quote-requests', quote, headers),
      rawRequest(origin, '/api/v1/quote-requests', { method: 'OPTIONS', headers }),
      get(origin, '/nothing', headers),
    ]);
    for (const answer of answers) {
      expect(Object.keys(answer.headers).filter((name) => name.startsWith('access-control'))).toEqual([]);
      expect(answer.headers['x-content-type-options']).toBe('nosniff');
      expect(answer.headers['cross-origin-resource-policy']).toBe('same-origin');
    }
    expect(answers[2].status).toBe(405);
  });
});

describe('mock server: paths and methods', () => {
  it.each([
    '/',
    '/api',
    '/api/v1',
    '/api/v2/vehicles',
    '/api/v1/nothing',
    '/api/v1/vehicles/',
    '//evil.example/api/v1/vehicles',
    '/api/v1/collections/nothing',
    '/api/v1/collections/constructor',
  ])('answers %s as an unknown path, never as an unknown vehicle', async (path) => {
    expect(problem(await rawRequest(await start(), path))).toEqual({
      status: 404,
      type: '/problems/route-not-found',
    });
  });

  it.each([
    ['DELETE', '/api/v1/vehicles', 'GET, HEAD'],
    ['POST', '/api/v1/vehicles/STK165047', 'GET, HEAD'],
    ['GET', '/api/v1/quote-requests', 'POST'],
    ['PUT', '/api/v1/sourcing-requests', 'POST'],
  ])('refuses %s %s and names the methods it has', async (method, path, allow) => {
    const answer = await rawRequest(await start(), path, { method });
    expect(problem(answer)).toEqual({ status: 405, type: '/problems/method-not-allowed' });
    expect(answer.headers.allow).toBe(allow);
  });

  it('answers HEAD like GET, without the body', async () => {
    const answer = await rawRequest(await start(), '/api/v1/reference-data', { method: 'HEAD' });
    expect(answer).toMatchObject({ status: 200, bytes: 0 });
  });
});

describe('mock server: stock', () => {
  it('finds one vehicle by its stock ID', async () => {
    const answer = await get(await start(), '/vehicles?q=stk165047&make=Toyota');
    expect(answer.headers['content-type']).toBe('application/json');
    expect(answer.headers['cache-control']).toBe('no-cache');
    expect(json(answer)).toMatchObject({
      items: [{ stockId: 'STK165047' }],
      total: 1,
      page: 1,
      pageCount: 1,
      matchedStockId: 'STK165047',
    });
  });

  it('filters, sorts and pages, with 12 vehicles on a page when no size is given', async () => {
    const origin = await start();
    const all = json(await get(origin, '/vehicles'));
    expect((all.items as unknown[]).length).toBeLessThanOrEqual(12);
    const cheapest = json(
      await get(
        origin,
        '/vehicles?fuel=petrol&fuel=hybrid&sort=priceLowToHigh&priceMinUsd=1&pageSize=2&page=2',
      ),
    );
    expect(cheapest).toMatchObject({ page: 2, matchedStockId: null });
    const items = cheapest.items as { fuel: string }[];
    expect(items).toHaveLength(2);
    expect(items.every(({ fuel }) => fuel === 'petrol' || fuel === 'hybrid')).toBe(true);
  });

  it.each([
    ['colour=white&color=white', '?color', 'not_allowed'],
    ['page=1&page=2', '?page', 'not_allowed'],
    ['fuel=petrol&fuel=petrol', '?fuel', 'not_allowed'],
    ['fuel=steam', '?fuel', 'invalid_format'],
    ['page=0', '?page', 'out_of_range'],
    ['pageSize=49', '?pageSize', 'out_of_range'],
    ['page=1.5', '?page', 'invalid_format'],
    ['page=%2B1', '?page', 'invalid_format'],
    ['page=', '?page', 'invalid_format'],
    ['priceMaxUsd=1e3', '?priceMaxUsd', 'invalid_format'],
    ['yearFrom=2023&yearTo=2019', '?yearTo', 'inverted_range'],
    ['priceMinUsd=2&priceMaxUsd=1', '?priceMaxUsd', 'inverted_range'],
    ['yearTo=2100', '?yearTo', 'out_of_range'],
    ['sourceCountry=jp', '?sourceCountry', 'invalid_format'],
    [`q=${'a'.repeat(101)}`, '?q', 'too_long'],
    ['make=', '?make', 'required'],
  ])('refuses the query %s', async (query, pointer, code) => {
    expect(problem(await get(await start(), `/vehicles?${query}`))).toEqual({
      status: 400,
      type: '/problems/invalid-query',
      errors: [{ pointer, code }],
    });
  });

  it('gets one vehicle, and names an unlisted one as such', async () => {
    const origin = await start();
    expect(json(await get(origin, '/vehicles/STK165047'))).toMatchObject({ stockId: 'STK165047' });
    expect(problem(await get(origin, '/vehicles/CCD-999999'))).toEqual({
      status: 404,
      type: '/problems/vehicle-not-found',
    });
    expect(problem(await get(origin, '/vehicles/nothing'))).toMatchObject({
      status: 400,
      type: '/problems/invalid-query',
    });
  });

  it('gets several vehicles in the order asked for, and the IDs that are not listed', async () => {
    const answer = json(
      await get(await start(), '/vehicles/batch?ids=CCD-104501&ids=CCD-999999&ids=STK165047'),
    );
    expect((answer.items as { stockId: string }[]).map(({ stockId }) => stockId)).toEqual([
      'CCD-104501',
      'STK165047',
    ]);
    expect(answer.missing).toEqual(['CCD-999999']);
  });

  it('refuses a batch without an ID or with more than 50', async () => {
    const origin = await start();
    const many = Array.from({ length: 51 }, (_, index) => `ids=CCD-${String(100000 + index)}`).join('&');
    expect(problem(await get(origin, '/vehicles/batch'))).toMatchObject({
      errors: [{ pointer: '?ids', code: 'required' }],
    });
    expect(problem(await get(origin, `/vehicles/batch?${many}`))).toMatchObject({
      errors: [{ pointer: '?ids', code: 'out_of_range' }],
    });
  });

  it('lists a collection in its order', async () => {
    const { items } = json(await get(await start(), '/collections/premium')) as {
      items: { stockId: string }[];
    };
    expect(items.map(({ stockId }) => stockId)).toEqual([
      'CCD-104804',
      'CCD-104802',
      'CCD-104803',
      'CCD-104233',
    ]);
  });

  it('gives a missing price as a state, never as 0', async () => {
    const { items } = json(await get(await start(), '/vehicles?pageSize=48')) as {
      items: { price: Record<string, unknown> }[];
    };
    const hidden = items.filter(({ price }) => price.kind === 'onRequest' || price.kind === 'unknown');
    expect(hidden.length).toBeGreaterThan(0);
    for (const { price } of hidden) expect(Object.keys(price)).toEqual(['kind']);
  });
});

describe('mock server: reference data', () => {
  it('says that it is a test system, and gives names and dates that the local data does not need', async () => {
    const answer = json(await get(await start(), '/reference-data'));
    expect(answer.isTestSystem).toBe(true);
    expect(answer).toMatchObject({
      currencies: expect.arrayContaining([
        {
          code: 'USD',
          ratePerUsd: 1,
          roundingStep: 100,
          asOf: expect.stringMatching(/^\d{4}-.*Z$/) as string,
        },
      ]) as unknown,
      destinations: {
        ports: expect.arrayContaining([{ id: 'LKHBA', countryCode: 'LK', name: 'Hambantota' }]) as unknown,
      },
    });
  });

  it('answers 304 while the data is the same', async () => {
    const origin = await start();
    const { etag = '' } = (await get(origin, '/reference-data')).headers;
    expect(etag).toMatch(/^"[\w-]+"$/);
    const again = await get(origin, '/reference-data', { 'If-None-Match': etag });
    expect(again).toMatchObject({ status: 304, bytes: 0, headers: { etag, 'cache-control': 'no-cache' } });
    expect((await get(origin, '/reference-data', { 'If-None-Match': '"other"' })).status).toBe(200);
  });
});

describe('mock server: photographs', () => {
  it('serves each listed size and format, with its own type', async () => {
    const origin = await start();
    const { image } = json(await get(origin, '/vehicles/STK165047')) as {
      image: { url: string; isActualVehicle: boolean; alternatives: { url: string; mediaType: string }[] };
    };
    expect(image.isActualVehicle).toBe(false);
    expect(image.url).toBe('/api/v1/media/suzuki-swift-800.webp');
    expect(image.alternatives.map(({ url }) => url).sort()).toEqual(
      ['400.avif', '400.webp', '800.avif', '800.webp'].map((name) => `/api/v1/media/suzuki-swift-${name}`),
    );
    for (const { url, mediaType } of image.alternatives) {
      const answer = await rawRequest(origin, url);
      expect(answer.status).toBe(200);
      expect(answer.headers['content-type']).toBe(mediaType);
      expect(answer.bytes).toBeGreaterThan(1000);
      expect(String(answer.bytes)).toBe(answer.headers['content-length']);
    }
  });

  it.each([
    '../vehicles.ts',
    '..%2Fvehicles.ts',
    '%2e%2e/%2e%2e/package.json',
    'LICENCES.md',
    'suzuki-swift-800.webp/',
    'suzuki-swift-800.webp%00',
    'hero-hall-768.webp',
    '',
  ])('refuses the name "%s", which is not in its list', async (name) => {
    expect(problem(await rawRequest(await start(), `/api/v1/media/${name}`))).toEqual({
      status: 404,
      type: '/problems/route-not-found',
    });
  });
});

describe('mock server: requests', () => {
  it.each([
    ['/quote-requests', quote, /^DEMO-Q-[0-9A-Z]{6,}$/],
    ['/sourcing-requests', sourcing, /^DEMO-S-[0-9A-Z]{6,}$/],
  ])('confirms %s as simulated, with a reference that is not a sequence', async (path, body, reference) => {
    const origin = await start();
    const answer = await post(origin, path, body);
    expect(answer.status).toBe(201);
    expect(answer.headers['cache-control']).toBe('no-store');
    expect(answer.headers.location).toBeUndefined();
    expect(json(answer)).toEqual({
      reference: expect.stringMatching(reference) as string,
      isSimulated: true,
    });
    const next = json(await post(origin, path, body, { 'Idempotency-Key': otherKey }));
    expect(next.reference).not.toBe(json(answer).reference);
  });

  it('takes a general quote with a message and no vehicle', async () => {
    const general = { destination: quote.destination, contact: sourcing.contact, message: 'A small car.' };
    expect((await post(await start(), '/quote-requests', general)).status).toBe(201);
  });

  it.each([
    ['text/plain', 415],
    ['application/x-www-form-urlencoded', 415],
    ['multipart/form-data; boundary=x', 415],
    ['application/jsonp', 415],
    ['', 415],
    ['application/json; charset=utf-8', 201],
    ['Application/JSON', 201],
  ])('answers the content type "%s" with %i', async (type, status) => {
    const answer = await post(await start(), '/quote-requests', quote, { 'Content-Type': type });
    expect(answer.status).toBe(status);
    if (status === 415) expect(problem(answer).type).toBe('/problems/unsupported-media-type');
  });

  it.each(['', '{', 'not json buyer@example.com'])(
    'answers the body %j as malformed, and does not repeat it',
    async (body) => {
      const answer = await post(await start(), '/quote-requests', body);
      expect(problem(answer)).toEqual({ status: 400, type: '/problems/malformed-request' });
      expect(answer.text).not.toContain('buyer@example.com');
    },
  );

  it.each(['"text"', '[]', 'null'])('answers the JSON %s, which is no object, as invalid', async (body) => {
    expect(problem(await post(await start(), '/quote-requests', body))).toEqual({
      status: 422,
      type: '/problems/invalid-fields',
      errors: [{ pointer: '#', code: 'invalid_format' }],
    });
  });

  it.each([undefined, '', 'abc', `${key}0`, key.replaceAll('-', '')])(
    'needs a UUID as the Idempotency-Key, not %j',
    async (value) => {
      const answer = await rawRequest(await start(), '/api/v1/quote-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(value === undefined ? {} : { 'Idempotency-Key': value }),
        },
        body: JSON.stringify(quote),
      });
      expect(problem(answer)).toEqual({ status: 400, type: '/problems/malformed-request' });
    },
  );

  it('refuses a body above 32 KiB, with and without a stated length', async () => {
    const origin = await start();
    const large = JSON.stringify({ ...quote, message: 'a'.repeat(33 * 1024) });
    const expected = { status: 413, type: '/problems/content-too-large' };
    expect(
      problem(await post(origin, '/quote-requests', large, { 'Content-Length': String(large.length) })),
    ).toEqual(expected);
    expect(problem(await post(origin, '/quote-requests', large, { 'Transfer-Encoding': 'chunked' }))).toEqual(
      expected,
    );
  });

  it.each<[string, string, unknown, string, string]>([
    ['an unknown field', '/quote-requests', { ...quote, admin: true }, '#/admin', 'not_allowed'],
    [
      'an unknown nested field',
      '/quote-requests',
      { ...quote, contact: { ...quote.contact, role: 'x' } },
      '#/contact/role',
      'not_allowed',
    ],
    [
      'a "__proto__" field',
      '/quote-requests',
      JSON.stringify(quote).replace('{', '{"__proto__":{"a":1},'),
      '#/__proto__',
      'not_allowed',
    ],
    ['no contact', '/quote-requests', { ...quote, contact: undefined }, '#/contact', 'required'],
    [
      'a contact of the wrong kind',
      '/quote-requests',
      { ...quote, contact: 'me' },
      '#/contact',
      'invalid_format',
    ],
    [
      'a name that is a number',
      '/quote-requests',
      { ...quote, contact: { ...quote.contact, name: 1 } },
      '#/contact/name',
      'invalid_format',
    ],
    [
      'a blank name',
      '/quote-requests',
      { ...quote, contact: { ...quote.contact, name: ' ' } },
      '#/contact/name',
      'required',
    ],
    [
      'a long name',
      '/quote-requests',
      { ...quote, contact: { ...quote.contact, name: 'a'.repeat(101) } },
      '#/contact/name',
      'too_long',
    ],
    [
      'a wrong email address',
      '/quote-requests',
      { ...quote, contact: { ...quote.contact, email: 'buyer' } },
      '#/contact/email',
      'invalid_format',
    ],
    [
      'a phone number without its country',
      '/quote-requests',
      { ...quote, contact: { ...quote.contact, contactCountryCode: undefined } },
      '#/contact/contactCountryCode',
      'required',
    ],
    [
      'a reply by phone without a number',
      '/sourcing-requests',
      { ...sourcing, contact: { ...sourcing.contact, contactCountryCode: 'KE', replyBy: 'phone' } },
      '#/contact/phone',
      'required',
    ],
    [
      'an unknown reply channel',
      '/quote-requests',
      { ...quote, contact: { ...quote.contact, replyBy: 'fax' } },
      '#/contact/replyBy',
      'invalid_format',
    ],
    [
      'no port',
      '/quote-requests',
      { ...quote, destination: { countryCode: 'LK' } },
      '#/destination/portId',
      'required',
    ],
    [
      'a port of another country',
      '/quote-requests',
      { ...quote, destination: { countryCode: 'LK', portId: 'KEMBA' } },
      '#/destination/portId',
      'not_allowed',
    ],
    [
      'a country without service',
      '/sourcing-requests',
      { ...sourcing, destination: { countryCode: 'FR' } },
      '#/destination/countryCode',
      'not_allowed',
    ],
    [
      'a general quote without a message',
      '/quote-requests',
      { ...quote, stockId: undefined, message: undefined },
      '#/message',
      'required',
    ],
    [
      'a long message',
      '/sourcing-requests',
      { ...sourcing, message: 'a'.repeat(2001) },
      '#/message',
      'too_long',
    ],
    [
      'a stock ID of the wrong form',
      '/quote-requests',
      { ...quote, stockId: 'swift' },
      '#/stockId',
      'invalid_format',
    ],
    ['no wishes', '/sourcing-requests', { ...sourcing, wishes: undefined }, '#/wishes', 'required'],
    [
      'inverted years',
      '/sourcing-requests',
      { ...sourcing, wishes: { yearFrom: 2023, yearTo: 2019 } },
      '#/wishes/yearTo',
      'inverted_range',
    ],
    [
      'an inverted budget',
      '/sourcing-requests',
      { ...sourcing, wishes: { budgetMinUsd: 2, budgetMaxUsd: 1 } },
      '#/wishes/budgetMaxUsd',
      'inverted_range',
    ],
    [
      'a budget of 0',
      '/sourcing-requests',
      { ...sourcing, wishes: { budgetMinUsd: 0 } },
      '#/wishes/budgetMinUsd',
      'out_of_range',
    ],
    [
      'a budget as text',
      '/sourcing-requests',
      { ...sourcing, wishes: { budgetMinUsd: '5' } },
      '#/wishes/budgetMinUsd',
      'invalid_format',
    ],
    [
      'an unknown body type',
      '/sourcing-requests',
      { ...sourcing, wishes: { bodyType: 'tank' } },
      '#/wishes/bodyType',
      'invalid_format',
    ],
  ])('refuses %s and names the field', async (_name, path, body, pointer, code) => {
    expect(problem(await post(await start(), path, body))).toEqual({
      status: 422,
      type: '/problems/invalid-fields',
      errors: [{ pointer, code }],
    });
  });

  it('keeps the list of refused fields short, whatever arrives', async () => {
    const many = Object.fromEntries(Array.from({ length: 200 }, (_, index) => [`field${String(index)}`, 1]));
    const long = { ['x'.repeat(5000)]: 1 };
    const origin = await start();
    const { errors } = problem(await post(origin, '/quote-requests', { ...quote, ...many }));
    expect(errors).toHaveLength(20);
    const answer = await post(origin, '/quote-requests', { ...quote, ...long });
    expect(problem(answer)).toMatchObject({ errors: [{ pointer: '#', code: 'not_allowed' }] });
  });

  it.each(['CCD-999999'])(
    'answers a quote for %s, which is not in stock, as not available',
    async (stockId) => {
      expect(problem(await post(await start(), '/quote-requests', { ...quote, stockId }))).toEqual({
        status: 409,
        type: '/problems/vehicle-not-available',
      });
    },
  );

  it('answers a quote for a reserved vehicle as not available', async () => {
    const origin = await start();
    const { items } = json(await get(origin, '/vehicles?pageSize=48')) as {
      items: { stockId: string; availability: string }[];
    };
    const reserved = items.find(({ availability }) => availability === 'reserved');
    expect(reserved).toBeDefined();
    const answer = await post(origin, '/quote-requests', { ...quote, stockId: reserved?.stockId });
    expect(problem(answer).type).toBe('/problems/vehicle-not-available');
  });
});

describe('mock server: one request for each key', () => {
  it('gives a repeat the first answer, also when both arrive together', async () => {
    const origin = await start({ submitDelayMs: 50 });
    const [first, second] = await Promise.all([
      post(origin, '/quote-requests', quote),
      post(origin, '/quote-requests', quote),
    ]);
    expect([first.status, second.status]).toEqual([201, 201]);
    expect(json(second)).toEqual(json(first));
    expect(json(await post(origin, '/quote-requests', quote))).toEqual(json(first));
    const reordered = Object.fromEntries(Object.entries(quote).reverse());
    expect(
      json(await post(origin, '/quote-requests', reordered, { 'Idempotency-Key': key.toUpperCase() })),
    ).toEqual(json(first));
  });

  it.each<[string, string, unknown]>([
    ['another body', '/quote-requests', { ...quote, message: 'Something else.' }],
    ['another kind of request', '/sourcing-requests', sourcing],
  ])('refuses the key for %s', async (_name, path, body) => {
    const origin = await start();
    await post(origin, '/quote-requests', quote);
    expect(problem(await post(origin, path, body))).toEqual({
      status: 422,
      type: '/problems/idempotency-key-reused',
    });
  });

  it('does not use up the key when it refuses a request', async () => {
    const origin = await start();
    expect((await post(origin, '/quote-requests', { ...quote, extra: 1 })).status).toBe(422);
    expect((await post(origin, '/quote-requests', { ...quote, stockId: 'CCD-999999' })).status).toBe(409);
    expect((await post(origin, '/quote-requests', quote)).status).toBe(201);
  });

  it('takes a fixed time, so sending is visible', async () => {
    const origin = await start({ submitDelayMs: 120 });
    const before = performance.now();
    await post(origin, '/quote-requests', quote);
    expect(performance.now() - before).toBeGreaterThanOrEqual(115);
  });

  it('refuses new requests when its memory is full, and still answers a repeat', async () => {
    const origin = await start({ maxStoredRequests: 1 });
    const first = await post(origin, '/quote-requests', quote);
    expect(problem(await post(origin, '/quote-requests', quote, { 'Idempotency-Key': otherKey }))).toEqual({
      status: 503,
      type: '/problems/unavailable',
    });
    expect(json(await post(origin, '/quote-requests', quote))).toEqual(json(first));
  });
});

describe('mock server: personal details', () => {
  const output = [vi.spyOn(process.stdout, 'write'), vi.spyOn(process.stderr, 'write')];
  const consoles = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) =>
    vi.spyOn(console, name),
  );
  beforeEach(() => {
    for (const spy of [...output, ...consoles]) spy.mockClear();
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('writes nothing about a request', async () => {
    const origin = await start();
    await post(origin, '/quote-requests', quote);
    await post(origin, '/quote-requests', { ...quote, contact: { ...quote.contact, email: 'buyer' } });
    await post(origin, '/quote-requests', '{"email":"buyer@example.com"');
    expect(consoles.flatMap((spy) => spy.mock.calls)).toEqual([]);
    expect(JSON.stringify(output.flatMap((spy) => spy.mock.calls))).not.toContain('buyer');
  });

  it('remembers a key and a keyed hash, never the request', () => {
    const store = new RequestStore(10);
    store.accept(key, '/quote-requests', quote, 'DEMO-Q');
    const memory = inspect(store, { depth: null, showHidden: true, maxArrayLength: null });
    expect(memory).toContain(key);
    for (const text of ['Example Buyer', 'buyer@example.com', '70 000 0000', 'Please include'])
      expect(memory).not.toContain(text);
  });
});

describe('mock server: scenarios for tests', () => {
  const scenario = (name: string) => ({ 'X-Mock-Scenario': name });

  it('ignores the header unless scenarios are switched on', async () => {
    expect((await get(await start(), '/vehicles', scenario('unavailable'))).status).toBe(200);
  });

  it('refuses an unknown scenario, so a spelling mistake cannot make a test pass', async () => {
    const origin = await start({ allowScenarios: true });
    expect((await get(origin, '/vehicles', scenario('unavailble'))).status).toBe(400);
  });

  it('can be empty, unavailable, rate limited or unreadable', async () => {
    const origin = await start({ allowScenarios: true });
    expect(json(await get(origin, '/vehicles', scenario('empty')))).toMatchObject({ items: [], total: 0 });
    expect(json(await get(origin, '/collections/premium', scenario('empty')))).toEqual({ items: [] });
    const unavailable = await get(origin, '/vehicles', scenario('unavailable'));
    expect(problem(unavailable)).toEqual({ status: 503, type: '/problems/unavailable' });
    expect(unavailable.headers['retry-after']).toMatch(/^\d+$/);
    const limited = await post(origin, '/quote-requests', quote, scenario('rate-limited'));
    expect(problem(limited)).toEqual({ status: 429, type: '/problems/rate-limited' });
    expect(limited.headers['retry-after']).toMatch(/^\d+$/);
    const unreadable = await get(origin, '/reference-data', scenario('invalid-response'));
    expect(unreadable.status).toBe(200);
    expect(json(unreadable)).not.toHaveProperty('catalogue');
  });

  it('can be slow', async () => {
    const origin = await start({ allowScenarios: true, slowDelayMs: 100 });
    const before = performance.now();
    expect((await get(origin, '/vehicles', scenario('slow'))).status).toBe(200);
    expect(performance.now() - before).toBeGreaterThanOrEqual(95);
  });

  it('can lose the answer after storing the request, and gives it to the repeat', async () => {
    const origin = await start({ allowScenarios: true });
    await expect(post(origin, '/quote-requests', quote, scenario('lost-answer'))).rejects.toThrow();
    const repeat = await post(origin, '/quote-requests', quote);
    expect(repeat.status).toBe(201);
    expect(json(await post(origin, '/quote-requests', quote))).toEqual(json(repeat));
    // It was stored the first time: the same key with another body is refused.
    expect((await post(origin, '/quote-requests', { ...quote, message: 'Other' })).status).toBe(422);
  });

  it('can have sold the vehicle, or refuse the email address', async () => {
    const origin = await start({ allowScenarios: true });
    expect(problem(await post(origin, '/quote-requests', quote, scenario('vehicle-sold'))).type).toBe(
      '/problems/vehicle-not-available',
    );
    expect(problem(await post(origin, '/sourcing-requests', sourcing, scenario('invalid-email')))).toEqual({
      status: 422,
      type: '/problems/invalid-fields',
      errors: [{ pointer: '#/contact/email', code: 'invalid_format' }],
    });
  });

  it('can leave out the stock IDs, or give only some', async () => {
    const origin = await start({ allowScenarios: true });
    const catalogue = async (name: string) =>
      (
        json(await get(origin, '/reference-data', scenario(name))) as {
          catalogue: { total: number; stockIds?: string[] };
        }
      ).catalogue;
    expect((await catalogue('no-stock-ids')).stockIds).toBeUndefined();
    const partial = await catalogue('partial-stock-ids');
    expect(partial.stockIds?.length).toBeGreaterThan(0);
    expect(partial.stockIds?.length).toBeLessThan(partial.total);
  });
});
