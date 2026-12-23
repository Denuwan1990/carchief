import { readFileSync } from 'node:fs';

import { Ajv2020 } from 'ajv/dist/2020.js';
import { load } from 'js-yaml';

/*
 * Reads docs/api/openapi.yaml and checks values against its schemas. OpenAPI
 * 3.1 schemas are JSON Schema 2020-12, which is the dialect of `Ajv2020`.
 * This is no complete check of the document against the OpenAPI specification.
 */

export type Json = Readonly<Record<string, unknown>>;

export const contract = load(
  readFileSync(new URL('../../docs/api/openapi.yaml', import.meta.url), 'utf8'),
) as Json;

export const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The value a local reference names, for example `#/components/schemas/Price`. */
export function resolve(reference: string): unknown {
  return reference
    .replace(/^#\//, '')
    .split('/')
    .map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'))
    .reduce<unknown>((value, part) => {
      if (!isObject(value) || !(part in value)) throw new Error(`Nothing at ${reference}`);
      return value[part];
    }, contract);
}

/** The value itself, or what it refers to. */
export function follow(value: unknown): Json {
  const target = isObject(value) && typeof value.$ref === 'string' ? follow(resolve(value.$ref)) : value;
  if (!isObject(target)) throw new Error('Expected an object in the contract');
  return target;
}

const ajv = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true, strictRequired: false });
// Formats of the contract, by hand: a further package would only be needed for these.
ajv.addFormat('uuid', /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
ajv.addFormat('date-time', {
  validate: (text: string) =>
    /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(text) &&
    !Number.isNaN(Date.parse(text)),
});
ajv.addFormat('uri-reference', { validate: (text: string) => URL.canParse(text, 'https://example.com') });
// The contract gives an exact pattern beside this one, so here it is only the outline of an address.
ajv.addFormat('idn-email', /^[^\s@]+@[^\s@]+$/);

const schemaPrefix = '#/components/schemas/';
/** The document is no schema itself, so each of its schemas gets an address of its own, and the references point there. */
const addressOf = (name: string) => `https://contract.example/${name}`;

const forAjv = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(forAjv)
    : isObject(value)
      ? Object.fromEntries(
          Object.entries(value).map(([key, entry]) => [
            key,
            key === '$ref' && typeof entry === 'string' && entry.startsWith(schemaPrefix)
              ? addressOf(entry.slice(schemaPrefix.length))
              : forAjv(entry),
          ]),
        )
      : value;

for (const [name, schema] of Object.entries(follow(resolve('#/components/schemas'))))
  ajv.addSchema({ $id: addressOf(name), ...(forAjv(schema) as Json) });

/** What is wrong with a value by the given schema. An empty list means that it is valid. */
export function problemsOf(schema: unknown, value: unknown): string[] {
  const validate = ajv.compile(forAjv(schema) as Json);
  if (validate(value)) return [];
  return (validate.errors ?? []).map(({ instancePath, message }) => `${instancePath} ${message ?? ''}`);
}

export const problemsOfNamed = (name: string, value: unknown) =>
  problemsOf({ $ref: `#/components/schemas/${name}` }, value);

export interface Operation {
  readonly method: string;
  readonly path: string;
  readonly definition: Json;
}

export const operations: readonly Operation[] = Object.entries(follow(contract.paths)).flatMap(
  ([path, item]) =>
    Object.entries(follow(item)).map(([method, definition]) => ({
      method,
      path,
      definition: follow(definition),
    })),
);

/** The operation that a request belongs to. A fixed path wins over one with a parameter. */
export function operationFor(method: string, path: string): Operation {
  const matches = operations.filter(
    (operation) =>
      operation.method === method.toLowerCase() &&
      new RegExp(`^${operation.path.replaceAll(/\{\w+\}/g, '[^/]+')}$`).test(path),
  );
  const match = matches.find((operation) => operation.path === path) ?? matches[0];
  if (match === undefined) throw new Error(`The contract has no ${method} ${path}`);
  return match;
}

/** What is wrong with an answer: a status without documentation, another content type, or another content. */
export function answerProblems(
  operation: Operation,
  answer: { readonly status: number; readonly contentType: string; readonly text: string },
): string[] {
  const responses = follow(operation.definition.responses);
  const documented = responses[String(answer.status)] ?? responses.default;
  const content = follow(follow(documented).content ?? {});
  if (Object.keys(content).length === 0) return answer.text === '' ? [] : ['a body that is not documented'];
  const media = content[answer.contentType];
  if (media === undefined) return [`the content type ${answer.contentType}`];
  return problemsOf(follow(media).schema, JSON.parse(answer.text));
}
