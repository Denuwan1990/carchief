import {
  LocalInventorySource,
  localReferenceData,
  SimulatedQuoteService,
  SimulatedSourcingService,
  type InventorySource,
  type QuoteService,
  type ReferenceData,
  type ReferenceDataSource,
  type SourcingService,
} from '@/services';
import { createHttpServices } from '@/services/http';

/**
 * The services the interface uses, chosen here and nowhere else. All of them
 * come from one place, so the forms always say where a request really goes.
 */
export interface AppServices {
  readonly inventory: InventorySource;
  readonly quote: QuoteService;
  readonly sourcing: SourcingService;
  readonly referenceData: ReferenceDataSource;
}

/** Fixed when the application is built (vite.config.ts), so each build holds the adapters of one source only. */
const usesHttp = import.meta.env.VITE_DATA_SOURCE === 'http';

/**
 * Reference data that is ready before the first render. The demonstration
 * brings its own. In HTTP mode it is null, and `ReferenceDataGate` loads it.
 */
export const initialReferenceData: ReferenceData | null = usesHttp ? null : localReferenceData();

function createLocalServices(latencyMs: number): AppServices {
  const simulation = { latencyMs };
  return {
    inventory: new LocalInventorySource(),
    quote: new SimulatedQuoteService({ simulation }),
    sourcing: new SimulatedSourcingService({ simulation }),
    referenceData: { load: () => Promise.resolve(localReferenceData()) },
  };
}

/**
 * Local mode (the default): demonstration stock, and requests that never leave
 * the browser. `latencyMs` delays those requests, so that sending is visible.
 * HTTP mode: the API contract in docs/api/openapi.yaml, on the same origin.
 */
export function createServices({ latencyMs = 0 }: { readonly latencyMs?: number } = {}): AppServices {
  return usesHttp ? createHttpServices() : createLocalServices(latencyMs);
}
