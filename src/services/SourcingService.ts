import {
  budgetIssue,
  messageIssue,
  validateRange,
  type BodyType,
  type ContactDetails,
  type DestinationSelection,
  type NumericRange,
} from '@/domain';

import { contactIssues } from './QuoteService';
import {
  RequestError,
  SimulatedRequestService,
  type RequestConfirmation,
  type RequestService,
} from './requestService';
import type { SimulationOptions } from './simulation';

/** A guided "find a car for me" request: what the buyer wants, where it goes, how to reply. */
export interface SourcingRequest {
  readonly wishes: {
    readonly make?: string | undefined;
    readonly model?: string | undefined;
    readonly bodyType?: BodyType | undefined;
    readonly year?: NumericRange | undefined;
    readonly budgetUsd?: NumericRange | undefined;
  };
  readonly destination: DestinationSelection;
  readonly contact: ContactDetails;
  readonly message?: string | undefined;
}

export type SourcingService = RequestService<SourcingRequest>;

/** Simulated sourcing service: validates, then returns a labelled confirmation. It never sends anything. */
export class SimulatedSourcingService implements SourcingService {
  private readonly service: SimulatedRequestService;

  constructor(options: { readonly simulation?: SimulationOptions | undefined } = {}) {
    this.service = new SimulatedRequestService('DEMO-S', options.simulation);
  }

  submit(
    request: SourcingRequest,
    signal?: AbortSignal,
    idempotencyKey?: string,
  ): Promise<RequestConfirmation> {
    const { year, budgetUsd } = request.wishes;
    const ranges = [year, budgetUsd].filter((range) => range !== undefined);
    const invalid =
      contactIssues(request.contact) ||
      !request.destination.countryCode ||
      messageIssue(request.message ?? '', false) !== null ||
      ranges.some((range) => !validateRange(range).valid) ||
      // The budget is in US dollars here.
      [budgetUsd?.from ?? null, budgetUsd?.to ?? null].some((amount) => budgetIssue(amount, 1) !== null);
    if (invalid)
      return Promise.reject(new RequestError('invalidRequest', 'The sourcing request is incomplete.'));
    return this.service.confirm(request, signal, idempotencyKey);
  }
}
