import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import type { StockId } from '../../src/domain';
import { LocalInventorySource, localReferenceData, type CollectionName } from '../../src/services';
import { readQuoteRequest, readSourcingRequest } from './bodies';
import { listMedia, mediaPath, type MediaFile } from './media';
import { Refusal } from './problems';
import { isStockIdForm, readBatch, readNothing, readSearch } from './queries';
import { RequestStore } from './requestStore';
import { readScenario, type Scenario } from './scenarios';
import { toWireReferenceData, toWireVehicle } from './wire';

/*
 * A mock of the proposed API contract, for this computer only. It exists to
 * show and test the HTTP adapters of the site. It serves invented vehicles,
 * stores no request, and is not a backend: see docs/api-integration.md.
 */

export interface MockServerOptions {
  /** Lets a test choose a failure with the header `X-Mock-Scenario`. */
  readonly allowScenarios: boolean;
  /** Time before a submission is answered, so the sending state is visible. */
  readonly submitDelayMs?: number | undefined;
  readonly slowDelayMs?: number | undefined;
  readonly maxStoredRequests?: number | undefined;
}

const base = '/api/v1';
const maxBodyBytes = 32 * 1024;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const photoFolder = new URL('../../src/data/photos/', import.meta.url);
const collectionNames: readonly CollectionName[] = ['latestArrivals', 'premium', 'recommended'];

const safetyHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

function sendJson(
  response: ServerResponse,
  status: number,
  body: unknown,
  headers: Readonly<Record<string, string>> = {},
): void {
  const text = JSON.stringify(body);
  response
    .writeHead(status, {
      'Content-Type': 'application/json',
      'Content-Length': String(Buffer.byteLength(text)),
      ...safetyHeaders,
      ...headers,
    })
    .end(text);
}

/** `no-cache` instead of the minutes a real service may allow, so stopping the mock is visible at once. */
const sendStock = (response: ServerResponse, body: unknown) => {
  sendJson(response, 200, body, { 'Cache-Control': 'no-cache' });
};

function sendRefusal(response: ServerResponse, refusal: Refusal, requestId?: string): void {
  sendJson(response, refusal.status, refusal.body(requestId), {
    ...refusal.headers,
    'Content-Type': 'application/problem+json',
    'Cache-Control': 'no-store',
  });
}

/** Only this server's own names. A page that points its domain at 127.0.0.1 sends its own name here. */
function checkHost(request: IncomingMessage): void {
  const port = String(request.socket.localPort);
  if (request.headers.host !== `127.0.0.1:${port}` && request.headers.host !== `localhost:${port}`)
    throw new Refusal('/problems/forbidden');
}

function checkMethod(request: IncomingMessage, allowed: readonly string[]): void {
  if (!allowed.includes(request.method ?? ''))
    throw new Refusal('/problems/method-not-allowed', [], { Allow: allowed.join(', ') });
}

/** Reads the body, and stops as soon as it is too large. */
async function readBody(request: IncomingMessage): Promise<unknown> {
  const type = (request.headers['content-type'] ?? '').split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/json') throw new Refusal('/problems/unsupported-media-type');
  // The rest of a large body is not read, so the connection cannot be used again.
  const tooLarge = () => new Refusal('/problems/content-too-large', [], { Connection: 'close' });
  if (Number(request.headers['content-length'] ?? 0) > maxBodyBytes) throw tooLarge();
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > maxBodyBytes) throw tooLarge();
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    // The original error quotes the body, so it goes no further.
    throw new Refusal('/problems/malformed-request');
  }
}

/** Creates the server without starting it. `startMockServer` starts it on the loopback address. */
export function createMockServer({
  allowScenarios,
  submitDelayMs = 900,
  slowDelayMs = 3000,
  maxStoredRequests = 10_000,
}: MockServerOptions): Server {
  const stock = new LocalInventorySource();
  const emptyStock = new LocalInventorySource({ vehicles: [] });
  const reference = localReferenceData();
  const store = new RequestStore(maxStoredRequests);
  // The list is made once, from the vehicles themselves.
  const media: Promise<ReadonlyMap<string, MediaFile>> = stock
    .search({})
    .then(({ items }) => listMedia(items));

  async function sendMedia(name: string, response: ServerResponse): Promise<void> {
    const file = (await media).get(name);
    if (file === undefined) throw new Refusal('/problems/route-not-found');
    const path = fileURLToPath(new URL(file.name, photoFolder));
    const { size } = await stat(path);
    response.writeHead(200, {
      'Content-Type': file.mediaType,
      'Content-Length': String(size),
      'Cache-Control': 'no-cache',
      ...safetyHeaders,
    });
    if (response.req.method === 'HEAD') {
      response.end();
      return;
    }
    createReadStream(path)
      .on('error', () => response.destroy())
      .pipe(response);
  }

  function sendReferenceData(request: IncomingMessage, response: ServerResponse, scenario: Scenario | null) {
    const { stockIds = [] } = reference.catalogue;
    const listed =
      scenario === 'no-stock-ids'
        ? undefined
        : scenario === 'partial-stock-ids'
          ? stockIds.slice(0, Math.floor(stockIds.length / 2))
          : stockIds;
    const body = toWireReferenceData(reference, listed);
    const etag = `"${createHash('sha256').update(JSON.stringify(body)).digest('base64url')}"`;
    const headers = { 'Cache-Control': 'no-cache', ETag: etag };
    if (request.headers['if-none-match'] === etag) {
      response.writeHead(304, { ...safetyHeaders, ...headers }).end();
      return;
    }
    sendJson(response, 200, body, headers);
  }

  async function submit(
    request: IncomingMessage,
    response: ServerResponse,
    path: '/quote-requests' | '/sourcing-requests',
    scenario: Scenario | null,
  ): Promise<void> {
    const body = await readBody(request);
    const key = String(request.headers['idempotency-key'] ?? '').toLowerCase();
    if (!uuid.test(key)) throw new Refusal('/problems/malformed-request');
    const isQuote = path === '/quote-requests';
    const details = isQuote ? readQuoteRequest(body, reference) : readSourcingRequest(body, reference);
    if (scenario === 'invalid-email')
      throw new Refusal('/problems/invalid-fields', [{ pointer: '#/contact/email', code: 'invalid_format' }]);

    // Nothing waits between `find` and `accept`, so no other attempt can run in between.
    const stockId = 'stockId' in details ? (details.stockId ?? undefined) : undefined;
    const vehicle = stockId === undefined ? null : await stock.getByStockId(stockId);
    const isRepeat = store.find(key, path, details) !== null;
    if (
      !isRepeat &&
      stockId !== undefined &&
      (vehicle?.availability !== 'inStock' || scenario === 'vehicle-sold')
    )
      throw new Refusal('/problems/vehicle-not-available');
    const confirmation = store.accept(key, path, details, isQuote ? 'DEMO-Q' : 'DEMO-S');
    if (scenario === 'lost-answer' && !isRepeat) {
      response.destroy();
      return;
    }
    await wait(submitDelayMs);
    sendJson(response, 201, confirmation, { 'Cache-Control': 'no-store' });
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    checkHost(request);
    // The path is compared as it arrived. Nothing decodes or tidies it, so `..` and `%2e` never match.
    const [path = '', ...rest] = (request.url ?? '').split('?');
    const search = rest.join('?');
    if (!path.startsWith(`${base}/`)) throw new Refusal('/problems/route-not-found');
    const route = path.slice(base.length);

    if (path.startsWith(mediaPath)) {
      checkMethod(request, ['GET', 'HEAD']);
      await sendMedia(path.slice(mediaPath.length), response);
      return;
    }

    const scenario = readScenario(request.headers['x-mock-scenario'], allowScenarios);
    if (scenario === 'unavailable') throw new Refusal('/problems/unavailable', [], { 'Retry-After': '30' });
    if (scenario === 'rate-limited') throw new Refusal('/problems/rate-limited', [], { 'Retry-After': '30' });
    if (scenario === 'invalid-response') {
      sendStock(response, { unexpected: true });
      return;
    }
    if (scenario === 'slow') await wait(slowDelayMs);

    if (route === '/quote-requests' || route === '/sourcing-requests') {
      checkMethod(request, ['POST']);
      readNothing(search);
      await submit(request, response, route, scenario);
      return;
    }

    const inventory = scenario === 'empty' ? emptyStock : stock;
    const stockId = /^\/vehicles\/([^/]+)$/.exec(route)?.[1];
    const collection = collectionNames.find((name) => route === `/collections/${name}`);
    if (
      route !== '/reference-data' &&
      route !== '/vehicles' &&
      stockId === undefined &&
      collection === undefined
    )
      throw new Refusal('/problems/route-not-found');
    checkMethod(request, ['GET', 'HEAD']);

    if (route === '/vehicles') {
      const { items, ...result } = await inventory.search(readSearch(search));
      sendStock(response, { items: items.map(toWireVehicle), ...result });
    } else if (route === '/vehicles/batch') {
      const { vehicles, missing } = await inventory.getByStockIds(readBatch(search));
      sendStock(response, { items: vehicles.map(toWireVehicle), missing });
    } else {
      readNothing(search);
      if (route === '/reference-data') sendReferenceData(request, response, scenario);
      else if (collection !== undefined) {
        const items = await inventory.listCollection(collection);
        sendStock(response, { items: items.map(toWireVehicle) });
      } else sendStock(response, toWireVehicle(await findVehicle(inventory, stockId ?? '')));
    }
  }

  const server = createServer((request, response) => {
    handle(request, response).catch((error: unknown) => {
      if (response.headersSent || response.destroyed) {
        response.destroy();
      } else if (error instanceof Refusal) {
        sendRefusal(response, error);
      } else {
        const requestId = randomUUID();
        // The kind of error only. Its text could hold a part of the request.
        console.error(`mock-api: ${error instanceof Error ? error.name : 'error'} (${requestId})`);
        sendRefusal(response, new Refusal('/problems/internal-error'), requestId);
      }
    });
  });
  // One person on one computer: short limits stop a forgotten client from holding the server.
  server.maxConnections = 200;
  server.headersTimeout = 5_000;
  server.requestTimeout = 10_000;
  return server;
}

async function findVehicle(inventory: LocalInventorySource, stockId: string) {
  if (!isStockIdForm(stockId)) throw new Refusal('/problems/invalid-query');
  const vehicle = await inventory.getByStockId(stockId satisfies StockId);
  if (vehicle === null) throw new Refusal('/problems/vehicle-not-found');
  return vehicle;
}

/** Starts the mock on 127.0.0.1. There is no option for another address. Port 0 takes a free one. */
export async function startMockServer({
  port,
  ...options
}: MockServerOptions & { readonly port: number }): Promise<{
  readonly server: Server;
  readonly url: string;
}> {
  const server = createMockServer(options);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return { server, url: `http://127.0.0.1:${String((server.address() as AddressInfo).port)}` };
}
