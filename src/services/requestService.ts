import { Simulation, type SimulationOptions } from './simulation';

/** The service has stored the request. `isSimulated` says that nobody will act on it, so the interface can label it honestly. */
export interface RequestConfirmation {
  readonly reference: string;
  readonly isSimulated: boolean;
}

/**
 * Why a request did not go through:
 * - `invalidRequest`: the service refused some details; `fields` names them when it can.
 * - `vehicleNotAvailable`: the vehicle can no longer be quoted.
 * - `rateLimited`: too many requests; nothing was accepted.
 * - `unavailable`: the service says that it did not accept the request.
 * - `unconfirmed`: no usable answer, so the request may have arrived.
 */
export type RequestErrorCode =
  'invalidRequest' | 'vehicleNotAvailable' | 'rateLimited' | 'unavailable' | 'unconfirmed';

/** A part of a request that a service can refuse, by the name the forms use. `other` is anything else. */
export type RequestField =
  | 'name'
  | 'email'
  | 'contactCountry'
  | 'phone'
  | 'replyBy'
  | 'country'
  | 'port'
  | 'message'
  | 'make'
  | 'model'
  | 'year'
  | 'budget'
  | 'other';

/**
 * Every service of requests takes an idempotency key, which names one
 * submission. The service must store the request once per key, answer a repeat
 * with the first confirmation, and refuse the key with another request. Without
 * a key each call is a new request. The browser can only repeat the key: that
 * nothing is stored twice depends on the service.
 */
export interface RequestService<T> {
  submit(request: T, signal?: AbortSignal, idempotencyKey?: string): Promise<RequestConfirmation>;
}

export class RequestError extends Error {
  override readonly name = 'RequestError';
  readonly code: RequestErrorCode;
  readonly fields: readonly RequestField[];

  constructor(code: RequestErrorCode, message: string, fields: readonly RequestField[] = []) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

/** A short fingerprint (FNV-1a) that tells two requests apart without keeping their contact details. */
function fingerprint(request: unknown): number {
  let hash = 0x811c9dc5;
  for (const char of JSON.stringify(request)) {
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 0x01000193) >>> 0;
  }
  return hash;
}

/**
 * Shared behaviour of the simulated request services: latency, failure,
 * cancellation, references and idempotency keys. Keys are remembered in memory
 * until the page closes, with a fingerprint of the request instead of its text.
 */
export class SimulatedRequestService {
  private count = 0;
  private readonly prefix: string;
  private readonly simulation: Simulation;
  private readonly stored = new Map<
    string,
    { readonly request: number; readonly confirmation: RequestConfirmation }
  >();

  constructor(prefix: string, simulation?: SimulationOptions) {
    this.prefix = prefix;
    this.simulation = new Simulation(simulation);
  }

  /** Stores the request once per key, and answers a repeat with the first confirmation. */
  confirm(request: unknown, signal?: AbortSignal, idempotencyKey?: string): Promise<RequestConfirmation> {
    return this.simulation.run(
      'submit',
      signal,
      () => {
        const known = idempotencyKey === undefined ? undefined : this.stored.get(idempotencyKey);
        if (known !== undefined) {
          if (known.request === fingerprint(request)) return known.confirmation;
          throw new RequestError('invalidRequest', 'This key was used for another request.');
        }
        this.count += 1;
        const confirmation = {
          reference: `${this.prefix}-${String(this.count).padStart(4, '0')}`,
          isSimulated: true,
        };
        if (idempotencyKey !== undefined) {
          this.stored.set(idempotencyKey, { request: fingerprint(request), confirmation });
        }
        return confirmation;
      },
      () => new RequestError('unavailable', 'The request could not be sent. Try again.'),
    );
  }
}
