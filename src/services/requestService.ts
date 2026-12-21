import { Simulation, type SimulationOptions } from './simulation';

/** Confirmation of a simulated request. `isSimulated` lets the interface label it honestly. */
export interface RequestConfirmation {
  readonly reference: string;
  readonly isSimulated: true;
}

export type RequestErrorCode = 'invalidRequest' | 'unavailable';

export class RequestError extends Error {
  override readonly name = 'RequestError';
  readonly code: RequestErrorCode;

  constructor(code: RequestErrorCode, message: string) {
    super(message);
    this.code = code;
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
