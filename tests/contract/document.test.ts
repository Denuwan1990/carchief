import { describe, expect, it } from 'vitest';

import { problemStatuses } from '@/services/http/problems';

import {
  contract,
  follow,
  isObject,
  operations,
  problemsOf,
  problemsOfNamed,
  resolve,
  type Json,
} from './contract';

/** Every object in the document, with its place. */
function* objects(value: unknown, place = '#'): Generator<readonly [string, Json]> {
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) yield* objects(item, `${place}/${String(index)}`);
  } else if (isObject(value)) {
    yield [place, value];
    for (const [key, item] of Object.entries(value))
      yield* objects(item, `${place}/${key.replaceAll('/', '~1')}`);
  }
}
const all = [...objects(contract)];
const references = all.flatMap(([place, { $ref }]) =>
  typeof $ref === 'string' ? [[place, $ref] as const] : [],
);

describe('the document', () => {
  it('is OpenAPI 3.1, says that it is a proposal, and names no private file', () => {
    expect(contract.openapi).toMatch(/^3\.1\.\d+$/);
    expect(follow(contract.info).title).toContain('proposal');
    expect(JSON.stringify(contract)).not.toMatch(/brain|C7\d|\/Users\//);
  });

  it('has something at the end of every reference', () => {
    expect(references.length).toBeGreaterThan(50);
    for (const [, reference] of references) expect(() => resolve(reference)).not.toThrow();
  });

  it('uses every component', () => {
    const used = new Set(references.map(([, reference]) => reference));
    const defined = Object.entries(follow(contract.components)).flatMap(([kind, items]) =>
      Object.keys(follow(items)).map((name) => `#/components/${kind}/${name}`),
    );
    expect(defined.filter((name) => !used.has(name))).toEqual([]);
  });

  it('has the seven operations, each with its own name', () => {
    expect(operations.map(({ method, path }) => `${method} ${path}`)).toEqual([
      'get /vehicles',
      'get /vehicles/batch',
      'get /vehicles/{stockId}',
      'get /collections/{name}',
      'get /reference-data',
      'post /quote-requests',
      'post /sourcing-requests',
    ]);
    const names = operations.map(({ definition }) => definition.operationId);
    expect(new Set(names).size).toBe(names.length);
    expect(names.every((name) => typeof name === 'string')).toBe(true);
  });

  it('defines each parameter of a path, and no other', () => {
    for (const { path, definition } of operations) {
      const parameters = ((definition.parameters ?? []) as unknown[]).map(follow);
      const inPath = parameters.filter((parameter) => parameter.in === 'path');
      expect(inPath.map(({ name }) => name)).toEqual(
        [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => name),
      );
      expect(inPath.every(({ required }) => required === true)).toBe(true);
      const names = parameters.map((parameter) => `${String(parameter.in)} ${String(parameter.name)}`);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('describes every error as a problem document', () => {
    for (const { definition } of operations) {
      const responses = Object.entries(follow(definition.responses));
      expect(responses.map(([status]) => status)).toContain('default');
      for (const [status, response] of responses) {
        if (/^[23]/.test(status)) continue;
        expect(Object.keys(follow(follow(response).content))).toEqual(['application/problem+json']);
      }
    }
  });
});

describe('the schemas and examples', () => {
  it('has schemas that Ajv accepts as JSON Schema 2020-12', () => {
    for (const name of Object.keys(follow(follow(contract.components).schemas)))
      expect(() => problemsOfNamed(name, null)).not.toThrow();
  });

  it('has examples that its own schemas accept', () => {
    let count = 0;
    for (const [place, holder] of all) {
      if (holder.schema === undefined) continue;
      const examples = Object.values(isObject(holder.examples) ? holder.examples : {}).map(
        (example) => follow(example).value,
      );
      if (holder.example !== undefined) examples.push(holder.example);
      for (const example of examples) {
        count += 1;
        expect(problemsOf(holder.schema, example), place).toEqual([]);
      }
    }
    expect(count).toBeGreaterThan(20);
  });

  it('gives each problem example the status that the client expects for its type', () => {
    const examples = Object.values(follow(follow(contract.components).examples))
      .map((example) => follow(example).value)
      .filter((value) => isObject(value) && typeof value.type === 'string') as {
      type: string;
      status: number;
    }[];
    expect(Object.fromEntries(examples.map(({ type, status }) => [type, status]))).toEqual(problemStatuses);
  });

  it('refuses what the rules forbid', () => {
    expect(problemsOfNamed('Price', { kind: 'known', amountUsd: 0 })).not.toEqual([]);
    expect(problemsOfNamed('Price', { kind: 'discounted', amountUsd: 5 })).not.toEqual([]);
    expect(problemsOfNamed('ImageUrl', 'javascript:alert(1)')).not.toEqual([]);
    expect(problemsOfNamed('ImageUrl', '//evil.example/a.webp')).not.toEqual([]);
    expect(problemsOfNamed('RequestConfirmation', { reference: 'DEMO-Q-1' })).not.toEqual([]);
  });
});
