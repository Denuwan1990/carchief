import { Refusal } from './problems';

/**
 * Behaviour that a test can ask for, one request at a time, with the header
 * `X-Mock-Scenario`. It works only when the server was started with
 * `--allow-scenarios`. The application never sends the header, and it is no
 * part of the API contract.
 */
export const scenarios = [
  /** No vehicles at all. */
  'empty',
  'unavailable',
  'rate-limited',
  /** A late answer. */
  'slow',
  /** Status 200 and JSON, with other content than the contract. */
  'invalid-response',
  /** The request is stored, then the connection breaks. A repeat with the same key gets its answer. */
  'lost-answer',
  /** The vehicle was sold while the form was open. */
  'vehicle-sold',
  /** The server refuses an email address that the form accepts. */
  'invalid-email',
  /** A large stock: the reference data has no list of stock IDs. */
  'no-stock-ids',
  /** A list of stock IDs that is shorter than the stock. */
  'partial-stock-ids',
] as const;

export type Scenario = (typeof scenarios)[number];

export function readScenario(header: string | string[] | undefined, isAllowed: boolean): Scenario | null {
  if (!isAllowed || header === undefined) return null;
  const scenario = scenarios.find((name) => name === header);
  if (scenario === undefined) throw new Refusal('/problems/malformed-request');
  return scenario;
}
