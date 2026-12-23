import type { CurrencyDefinition, Port, SearchCatalogue } from '@/domain';

/**
 * Where a request goes: nowhere (it stays in the browser), to a test server,
 * or to CarChief. The forms and the privacy page say it before anything is sent.
 */
export type RequestMode = 'local' | 'testSystem' | 'live';

/** What the interface must know before its first search: options, currencies and destinations. */
export interface ReferenceData {
  readonly catalogue: SearchCatalogue;
  /** The first one is the default. */
  readonly currencies: readonly CurrencyDefinition[];
  /** ISO codes of the destination countries, in display order. */
  readonly countryCodes: readonly string[];
  readonly ports: readonly Port[];
  readonly requestMode: RequestMode;
}

/**
 * Loads the reference data of a service, once, before the first search. The
 * local data needs no source: it is part of the build and ready at once.
 */
export interface ReferenceDataSource {
  load(signal?: AbortSignal): Promise<ReferenceData>;
}
