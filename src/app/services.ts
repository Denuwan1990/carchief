import {
  LocalInventorySource,
  localReferenceData,
  SimulatedQuoteService,
  SimulatedSourcingService,
  type InventorySource,
  type QuoteService,
  type ReferenceData,
  type SourcingService,
} from '@/services';

/** The services the interface uses, chosen here and nowhere else. */
export interface AppServices {
  readonly inventory: InventorySource;
  readonly quote: QuoteService;
  readonly sourcing: SourcingService;
}

/**
 * Reference data that is ready before the first render. The demonstration
 * brings its own; a service that must load it first gives null here.
 */
export const initialReferenceData: ReferenceData | null = localReferenceData();

/**
 * The local services: demonstration stock, and requests that never leave the
 * browser. `latencyMs` delays the requests only, so that sending is visible.
 */
export function createServices({ latencyMs = 0 }: { readonly latencyMs?: number } = {}): AppServices {
  const simulation = { latencyMs };
  return {
    inventory: new LocalInventorySource(),
    quote: new SimulatedQuoteService({ simulation }),
    sourcing: new SimulatedSourcingService({ simulation }),
  };
}
