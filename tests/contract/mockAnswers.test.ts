import { describe, expect, it } from 'vitest';

import { createMockServer } from '../../tools/mock-api/server';
import { listen } from '../integration/loopback';
import { rawRequest, type RawRequest } from '../integration/rawRequest';
import { answerProblems, follow, operationFor, operations, resolve } from './contract';

const example = (name: string) => follow(resolve(`#/components/examples/${name}`)).value;

/** Asks a new mock server, and gives what the contract says against its answer. */
async function ask(method: string, path: string, options: RawRequest = {}) {
  const origin = await listen(createMockServer({ allowScenarios: true, submitDelayMs: 0, slowDelayMs: 0 }));
  const answer = await rawRequest(origin, `/api/v1${path}`, { ...options, method });
  const operation = operationFor(method, path.split('?')[0] ?? '');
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

type Case = [path: string, status: number, options?: RawRequest];

const reads: Case[] = [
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
  ].flatMap((path): Case[] => [
    [path, 503, scenario('unavailable')],
    [path, 429, scenario('rate-limited')],
    [path, 403, { headers: { Host: 'evil.example' } }],
  ]),
];

const examples = {
  '/quote-requests': ['QuoteForVehicle', 'QuoteGeneral'],
  '/sourcing-requests': ['SourcingFamilyCar'],
};
const refusals = (first: string): [string, number, RawRequest][] => [
  ['a missing key', 400, submission(example(first), { 'Idempotency-Key': '' })],
  ['another content type', 415, submission(example(first), { 'Content-Type': 'text/plain' })],
  ['a large body', 413, submission('a'.repeat(33 * 1024))],
  ['an unknown field', 422, submission({ ...follow(example(first)), extra: 1 })],
  ['a refused email address', 422, submission(example(first), { 'X-Mock-Scenario': 'invalid-email' })],
  ['a limit', 429, submission(example(first), { 'X-Mock-Scenario': 'rate-limited' })],
  ['no service', 503, submission(example(first), { 'X-Mock-Scenario': 'unavailable' })],
];
const soldVehicle = submission(example('QuoteForVehicle'), { 'X-Mock-Scenario': 'vehicle-sold' });

/** Asks for the reference data twice, the second time with the tag of the first answer. */
async function askAgain() {
  const origin = await listen(createMockServer({ allowScenarios: false }));
  const first = await rawRequest(origin, '/api/v1/reference-data');
  return rawRequest(origin, '/api/v1/reference-data', {
    headers: { 'If-None-Match': first.headers.etag ?? '' },
  });
}

describe('the answers of the mock server follow the contract', () => {
  it.each(reads)('GET %s: %i', async (path, status, options) => {
    expect(await ask('GET', path, options)).toEqual({ status, problems: [] });
  });

  for (const [path, names] of Object.entries(examples)) {
    const [first = ''] = names;
    it.each(names)(`POST ${path} takes the example %s`, async (name) => {
      expect(await ask('POST', path, submission(example(name)))).toEqual({ status: 201, problems: [] });
    });

    it.each(refusals(first))(`POST ${path} with %s: %i`, async (_name, status, options) => {
      expect(await ask('POST', path, options)).toEqual({ status, problems: [] });
    });
  }

  it('POST /quote-requests for a sold vehicle: 409', async () => {
    expect(await ask('POST', '/quote-requests', soldVehicle)).toEqual({ status: 409, problems: [] });
  });

  it('GET /reference-data again: 304 without a body', async () => {
    const again = await askAgain();
    expect(again.status).toBe(304);
    const operation = operationFor('get', '/reference-data');
    expect(answerProblems(operation, { status: again.status, contentType: '', text: again.text })).toEqual(
      [],
    );
  });

  it('finds a mistake when there is one', async () => {
    const { problems } = await ask('GET', '/reference-data', scenario('invalid-response'));
    expect(problems.length).toBeGreaterThan(0);
  });

  // Asks everything itself, so it does not need the tests above to have run.
  it('has reached every documented answer, except one that the mock never gives', async () => {
    type Question = readonly [method: string, path: string, options: RawRequest | undefined];
    const asked: readonly Question[] = [
      ...reads.map(([path, , options]): Question => ['get', path, options]),
      ...Object.entries(examples).flatMap(([path, [first = '']]): Question[] => [
        ['post', path, submission(example(first))],
        ...refusals(first).map(([, , options]): Question => ['post', path, options]),
      ]),
      ['post', '/quote-requests', soldVehicle],
    ];
    const reached = new Set([`get /reference-data ${String((await askAgain()).status)}`]);
    for (const [method, path, options] of asked) {
      const operation = operationFor(method, path.split('?')[0] ?? '');
      const { status } = await ask(method, path, options);
      reached.add(`${operation.method} ${operation.path} ${String(status)}`);
    }
    const documented = operations.flatMap((operation) =>
      Object.keys(follow(operation.definition.responses))
        .filter((status) => status !== 'default')
        .map((status) => `${operation.method} ${operation.path} ${status}`),
    );
    // The mock lets a second attempt wait for the first answer, so it has no "request-in-progress".
    expect(documented.filter((name) => !reached.has(name))).toEqual(['post /sourcing-requests 409']);
  });
});
