import { afterEach, describe, expect, it, vi } from 'vitest';

import { createHttpClient, type HttpClient } from '@/services/http/httpClient';

import { answer, serve } from './loopback';

const key = '2f1c0d5e-7a0b-4a53-9a43-0d6f3f1f9f10';
const readName = (value: unknown): string => {
  const { name } = value as { name?: unknown };
  if (typeof name !== 'string') throw new Error('name is not a text');
  return name;
};
const problem = (type: string, status: number, more: object = {}) =>
  answer(
    status,
    'application/problem+json',
    JSON.stringify({ type, title: 'Private detail', status, ...more }),
  );
const clientFor = (basePath: string, limits: { readTimeoutMs?: number; submitTimeoutMs?: number } = {}) =>
  createHttpClient({ basePath, ...limits });
const get = (client: HttpClient, signal?: AbortSignal) => client.get('/thing', readName, signal);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('a usable answer', () => {
  it('is decoded', async () => {
    const base = await answer(200, 'application/json; charset=utf-8', '{"name":"Swift"}');
    await expect(get(clientFor(base))).resolves.toBe('Swift');
  });

  it('comes from a request without cookies that follows no redirect', async () => {
    const base = await answer(200, 'application/json', '{"name":"Swift"}');
    const fetched = vi.spyOn(globalThis, 'fetch');
    await get(clientFor(base));
    await clientFor(base).post('/thing', {}, readName, key);
    for (const [, options] of fetched.mock.calls)
      expect(options).toMatchObject({ credentials: 'omit', redirect: 'error' });
  });

  it('to a submission got the body as JSON and the idempotency key, and neither in the address', async () => {
    const seen: { method?: string; url?: string; type?: string; key?: unknown; body: string } = { body: '' };
    const base = await serve((request, response) => {
      seen.method = request.method ?? '';
      seen.url = request.url ?? '';
      seen.type = request.headers['content-type'] ?? '';
      seen.key = request.headers['idempotency-key'];
      request.on('data', (chunk: Buffer) => (seen.body += chunk.toString()));
      request.on('end', () => {
        response.writeHead(201, { 'Content-Type': 'application/json' }).end('{"name":"stored"}');
      });
    });
    await clientFor(base).post('/things', { message: 'Hello' }, readName, key);
    expect(seen).toEqual({
      method: 'POST',
      url: '/things',
      type: 'application/json',
      key,
      body: '{"message":"Hello"}',
    });
  });
});

describe('an answer that cannot be used', () => {
  it.each([
    ['a page with status 200', 200, 'text/html', '<!doctype html><p>Hello</p>'],
    ['a page with status 404', 404, 'text/html', '<!doctype html><p>Not here</p>'],
    ['JSON that is cut off', 200, 'application/json', '{"name":'],
    ['JSON of another shape', 200, 'application/json', '{"title":"Swift"}'],
    ['JSON with another content type', 200, 'text/plain', '{"name":"Swift"}'],
    ['an empty answer', 204, 'application/json', ''],
    ['an error that is not a problem document', 503, 'application/json', '{"error":"down"}'],
    ['a problem document without a type', 503, 'application/problem+json', '{"status":503}'],
  ])('%s is an invalid response', async (_name, status, type, body) => {
    await expect(get(clientFor(await answer(status, type, body)))).rejects.toMatchObject({
      name: 'HttpError',
      kind: 'invalidResponse',
      status,
      problemType: null,
    });
  });

  it('never repeats the text of the answer in the error', async () => {
    const base = await answer(200, 'application/json', '{"buyer@example.com": oops');
    const error = await get(clientFor(base)).catch((reason: unknown) => reason as Error);
    expect(`${String(error)} ${JSON.stringify(error)}`).not.toContain('buyer');
    expect((error as Error).cause).toBeUndefined();
  });
});

describe('a problem document', () => {
  it('gives its type, status and the pointers to the fields, but no text of the server', async () => {
    const base = await problem('/problems/invalid-fields', 422, {
      errors: [{ pointer: '#/contact/email', code: 'invalid_format' }, { pointer: 7 }, null],
    });
    const error = await get(clientFor(base)).catch((reason: unknown) => reason as Error);
    expect(error).toMatchObject({
      kind: 'problem',
      status: 422,
      problemType: '/problems/invalid-fields',
      pointers: ['#/contact/email'],
    });
    expect(String(error)).not.toContain('Private detail');
  });

  it.each([
    ['an unknown type', '/problems/tea-pot', 418],
    ['a type that belongs to another status', '/problems/vehicle-not-found', 500],
  ])('with %s has no usable type', async (_name, type, status) => {
    await expect(get(clientFor(await problem(type, status)))).rejects.toMatchObject({
      kind: 'problem',
      status,
      problemType: null,
    });
  });
});

describe('no answer', () => {
  it('is a network error when nothing listens', async () => {
    // Port 1 on loopback: refused at once.
    await expect(get(clientFor('http://127.0.0.1:1'))).rejects.toMatchObject({
      kind: 'network',
      status: null,
    });
  });

  it('is a network error when the connection closes before the answer', async () => {
    const base = await serve((request) => request.socket.destroy());
    await expect(get(clientFor(base))).rejects.toMatchObject({ kind: 'network' });
  });

  it('is a network error when the connection closes in the middle of the answer', async () => {
    const base = await serve((request, response) => {
      response.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': '100' });
      response.write('{"name":', () => request.socket.destroy());
    });
    await expect(get(clientFor(base))).rejects.toMatchObject({ kind: 'network' });
  });

  it('is a network error when the server redirects, and the other address is never asked', async () => {
    let asked = false;
    const other = await serve((_request, response) => {
      asked = true;
      response.end();
    });
    const base = await serve((_request, response) => {
      response.writeHead(302, { Location: other }).end();
    });
    await expect(get(clientFor(base))).rejects.toMatchObject({ kind: 'network' });
    expect(asked).toBe(false);
  });
});

describe('time limits', () => {
  it('end a read that gets no answer', async () => {
    const base = await serve(() => undefined);
    await expect(get(clientFor(base, { readTimeoutMs: 40 }))).rejects.toMatchObject({
      kind: 'timeout',
      status: null,
    });
  });

  it('also cover an answer that starts and never ends', async () => {
    const base = await serve((_request, response) => {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.write('{');
    });
    await expect(get(clientFor(base, { readTimeoutMs: 60 }))).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('are separate for a submission', async () => {
    const base = await serve((_request, response) => {
      setTimeout(() => {
        response.writeHead(201, { 'Content-Type': 'application/json' }).end('{"name":"late"}');
      }, 80);
    });
    const client = clientFor(base, { readTimeoutMs: 20, submitTimeoutMs: 2000 });
    await expect(client.post('/things', {}, readName, key)).resolves.toBe('late');
    await expect(get(client)).rejects.toMatchObject({ kind: 'timeout' });
  });
});

describe('cancellation', () => {
  it('rejects with an AbortError and sends nothing when it is already cancelled', async () => {
    let requests = 0;
    const base = await serve((_request, response) => {
      requests += 1;
      response.end();
    });
    await expect(get(clientFor(base), AbortSignal.abort())).rejects.toMatchObject({ name: 'AbortError' });
    expect(requests).toBe(0);
  });

  it('closes the connection of a running request and rejects with an AbortError', async () => {
    const controller = new AbortController();
    let closed: () => void = () => undefined;
    const connectionClosed = new Promise<void>((resolve) => (closed = resolve));
    const base = await serve((request) => {
      request.socket.on('close', () => {
        closed();
      });
      controller.abort();
    });
    await expect(get(clientFor(base), controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    await connectionClosed;
  });
});
