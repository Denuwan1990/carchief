import type { DestinationSelection, StockId } from '@/domain';

import { RequestError, SimulatedRequestService, type RequestConfirmation } from './requestService';
import type { SimulationOptions } from './simulation';

export interface ContactDetails {
  readonly name: string;
  readonly email: string;
  readonly phone?: string | undefined;
}

/** A quotation request for a specific vehicle (stockId) or a general enquiry (null). */
export interface QuoteRequest {
  readonly stockId: StockId | null;
  readonly destination: DestinationSelection;
  readonly contact: ContactDetails;
  readonly message?: string | undefined;
}

export interface QuoteService {
  submit(request: QuoteRequest, signal?: AbortSignal): Promise<RequestConfirmation>;
}

export function contactIssues(contact: ContactDetails): boolean {
  return contact.name.trim() === '' || !/^[^\s@]+@[^\s@]+$/.test(contact.email.trim());
}

/** Simulated quotation service: validates, then returns a labelled confirmation. It never sends anything. */
export class SimulatedQuoteService implements QuoteService {
  private readonly service: SimulatedRequestService;

  constructor(options: { readonly simulation?: SimulationOptions | undefined } = {}) {
    this.service = new SimulatedRequestService('DEMO-Q', options.simulation);
  }

  submit(request: QuoteRequest, signal?: AbortSignal): Promise<RequestConfirmation> {
    if (contactIssues(request.contact) || !request.destination.countryCode) {
      return Promise.reject(new RequestError('invalidRequest', 'The quotation request is incomplete.'));
    }
    return this.service.confirm(signal);
  }
}
