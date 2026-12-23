import type { InventorySource } from '../InventorySource';
import type { QuoteService } from '../QuoteService';
import type { ReferenceDataSource } from '../ReferenceData';
import type { SourcingService } from '../SourcingService';
import { createHttpClient, type HttpClientOptions } from './httpClient';
import { HttpInventorySource } from './HttpInventorySource';
import { HttpReferenceDataSource } from './HttpReferenceDataSource';
import { HttpRequestService } from './HttpRequestService';
import { toQuoteBody, toSourcingBody } from './requestBodies';

export interface HttpServices {
  readonly inventory: InventorySource;
  readonly quote: QuoteService;
  readonly sourcing: SourcingService;
  readonly referenceData: ReferenceDataSource;
}

/** All adapters over one client, so they always speak to the same service. */
export function createHttpServices(options?: HttpClientOptions): HttpServices {
  const client = createHttpClient(options);
  return {
    inventory: new HttpInventorySource(client),
    quote: new HttpRequestService(client, '/quote-requests', toQuoteBody),
    sourcing: new HttpRequestService(client, '/sourcing-requests', toSourcingBody),
    referenceData: new HttpReferenceDataSource(client),
  };
}
