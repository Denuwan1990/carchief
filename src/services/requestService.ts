import { Simulation, type SimulationOptions } from './simulation';

/** Confirmation of a simulated request. `isSimulated` lets the interface label it honestly. */
export interface RequestConfirmation {
  readonly reference: string;
  readonly isSimulated: true;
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

/** Shared behaviour of the simulated request services: latency, failure, cancellation, references. */
export class SimulatedRequestService {
  private count = 0;
  private readonly prefix: string;
  private readonly simulation: Simulation;

  constructor(prefix: string, simulation?: SimulationOptions) {
    this.prefix = prefix;
    this.simulation = new Simulation(simulation);
  }

  confirm(signal?: AbortSignal): Promise<RequestConfirmation> {
    return this.simulation.run(
      'submit',
      signal,
      () => {
        this.count += 1;
        return {
          reference: `${this.prefix}-${String(this.count).padStart(4, '0')}`,
          isSimulated: true as const,
        };
      },
      () => new RequestError('unavailable', 'The request could not be sent. Try again.'),
    );
  }
}
