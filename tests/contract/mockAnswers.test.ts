import { beforeAll, describe, expect, it } from 'vitest';

import { createMockServer } from '../../tools/mock-api/server';
import { listen } from '../integration/loopback';
import { rawRequest, type RawRequest } from '../integration/rawRequest';
import { answerProblems, follow, operationFor, operations, resolve } from './contract';

const example = (name: string) => follow(resolve(`#/components/examples/${name}`)).value;
const reached = new Set<string>();

/** Asks a new mock server, and gives what the contract says against its answer. */
async function ask(method: string, path: string, options: RawRequest = {}) {
  const origin = await listen(createMockServer({ allowScenarios: true, submitDelayMs: 0, slowDelayMs: 0 }));
  const answer = await rawRequest(origin, `/api/v1${path}`, { ...options, method });
  const operation = operationFor(method, path.split('?')[0] ?? '');
  reached.add(`${operation.method} ${operation.path} ${String(answer.status)}`);
  return {
    status: answer.status,
    problems: answerProblems(operation, {
      status: answer.status,
      contentType: answer.headers['content-type'] ?? '',
      text: answer.text,
    }),
  };
}

const submission = (body: unknown, headers: Record<string, string> = {}): RawRequest => ({
  headers: {
    'Content-Type': 'application/json',
    'Idempotency-Key': '2f1c0d5e-7a0b-4a53-9a43-0d6f3f1f9f10',
    ...headers,
  },
  body: JSON.stringify(body),
});
const scenario = (name: string) => ({ headers: { 'X-Mock-Scenario': name } });

describe('the answers of the mock server follow the contract', () => {
  beforeAll(() => {
    reached.clear();
  });

  it.each<[string, number, RawRequest?]>([
    ['/vehicles?pageSize=48', 200],
    ['/vehicles?q=STK165047', 200],
    ['/vehicles?q=nothing', 200],
    ['/vehicles', 200, scenario('empty')],
    ['/vehicles?page=0', 400],
    ['/vehicles/batch?ids=STK165047&ids=CCD-999999', 200],
    ['/vehicles/batch', 400],
    ['/vehicles/STK165047', 200],
    ['/vehicles/CCD-999999', 404],
    ['/vehicles/x', 400],
    ['/collections/latestArrivals', 200],
    ['/collections/premium', 200],
    ['/collections/recommended', 200],
    ['/collections/premium', 200, scenario('empty')],
    ['/collections/other', 404],
    ['/reference-data', 200],
    ['/reference-data', 200, scenario('no-stock-ids')],
    ['/reference-data', 200, scenario('partial-stock-ids')],
    ...[
      '/vehicles',
      '/vehicles/batch',
      '/vehicles/STK165047',
      '/collections/premium',
      '/reference-data',
    ].flatMap((path): [string, number, RawRequest][] => [
      [path, 503, scenario('unavailable')],
      [path, 429, scenario('rate-limited')],
      [path, 403, { headers: { Host: 'evil.example' } }],
    ]),
  ])('GET %s: %i', async (path, status, options) => {
    expect(await ask('GET', path, options)).toEqual({ status, problems: [] });
  });

  const examples = {
    '/quote-requests': ['QuoteForVehicle', 'QuoteGeneral'],
    '/sourcing-requests': ['SourcingFamilyCar'],
  };
  for (const [path, names] of Object.entries(examples)) {
    const [first = ''] = names;
    it.each(names)(`POST ${path} takes the example %s`, async (name) => {
      expect(await ask('POST', path, submission(example(name)))).toEqual({ status: 201, problems: [] });
    });

    it.each<[string, number, RawRequest]>([
      ['a missing key', 400, submission(example(first), { 'Idempotency-Key': '' })],
      ['another content type', 415, submission(example(first), { 'Content-Type': 'text/plain' })],
      ['a large body', 413, submission('a'.repeat(33 * 1024))],
      ['an unknown field', 422, submission({ ...follow(example(first)), extra: 1 })],
      ['a refused email address', 422, submission(example(first), { 'X-Mock-Scenario': 'invalid-email' })],
      ['a limit', 429, submission(example(first), { 'X-Mock-Scenario': 'rate-limited' })],
      ['no service', 503, submission(example(first), { 'X-Mock-Scenario': 'unavailable' })],
    ])(`POST ${path} with %s: %i`, async (_name, status, options) => {
      expect(await ask('POST', path, options)).toEqual({ status, problems: [] });
    });
  }

  it('POST /quote-requests for a sold vehicle: 409', async () => {
    const options = submission(example('QuoteForVehicle'), { 'X-Mock-Scenario': 'vehicle-sold' });
    expect(await ask('POST', '/quote-requests', options)).toEqual({ status: 409, problems: [] });
  });

  it('GET /reference-data again: 304 without a body', async () => {
    const origin = await listen(createMockServer({ allowScenarios: false }));
    const first = await rawRequest(origin, '/api/v1/reference-data');
    const again = await rawRequest(origin, '/api/v1/reference-data', {
      headers: { 'If-None-Match': first.headers.etag ?? '' },
    });
    reached.add(`get /reference-data ${String(again.status)}`);
    const operation = operationFor('get', '/reference-data');
    expect(answerProblems(operation, { status: again.status, contentType: '', text: again.text })).toEqual(
      [],
    );
  });

  it('finds a mistake when there is one', async () => {
    const { problems } = await ask('GET', '/reference-data', scenario('invalid-response'));
    expect(problems.length).toBeGreaterThan(0);
  });

  it('has reached every documented answer, except one that the mock never gives', () => {
    const documented = operations.flatMap(({ method, path, definition }) =>
      Object.keys(follow(definition.responses))
        .filter((status) => status !== 'default')
        .map((status) => `${method} ${path} ${status}`),
    );
    // The mock lets a second attempt wait for the first answer, so it has no "request-in-progress".
    expect(documented.filter((name) => !reached.has(name))).toEqual(['post /sourcing-requests 409']);
  });
});
