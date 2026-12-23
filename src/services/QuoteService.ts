import {
  messageIssue,
  validateContact,
  type ContactDetails,
  type DestinationSelection,
  type StockId,
} from '@/domain';

import {
  RequestError,
  SimulatedRequestService,
  type RequestConfirmation,
  type RequestService,
} from './requestService';
import type { SimulationOptions } from './simulation';

/**
 * A quotation request for a specific vehicle (stockId) or a general enquiry
 * (null, which needs a message saying what to quote). A port is always needed.
 */
export interface QuoteRequest {
  readonly stockId: StockId | null;
  readonly destination: DestinationSelection;
  readonly contact: ContactDetails;
  readonly message?: string | undefined;
}

export type QuoteService = RequestService<QuoteRequest>;

export function contactIssues(contact: ContactDetails): boolean {
  return Object.keys(validateContact(contact)).length > 0;
}

/** Simulated quotation service: validates, then returns a labelled confirmation. It never sends anything. */
export class SimulatedQuoteService implements QuoteService {
  private readonly service: SimulatedRequestService;

  constructor(options: { readonly simulation?: SimulationOptions | undefined } = {}) {
    this.service = new SimulatedRequestService('DEMO-Q', options.simulation);
  }

  submit(request: QuoteRequest, signal?: AbortSignal, idempotencyKey?: string): Promise<RequestConfirmation> {
    if (
      contactIssues(request.contact) ||
      !request.destination.countryCode ||
      request.destination.portId === null ||
      messageIssue(request.message ?? '', request.stockId === null) !== null
    ) {
      return Promise.reject(new RequestError('invalidRequest', 'The quotation request is incomplete.'));
    }
    return this.service.confirm(request, signal, idempotencyKey);
  }
}
