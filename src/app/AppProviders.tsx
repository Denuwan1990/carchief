import { useMemo, useState, type ReactNode } from 'react';
import { RouterProvider } from 'react-aria-components';
import { useHref, useNavigate } from 'react-router';

import {
  COMPARE_LIMIT,
  completeStockIds,
  contactCountries,
  type DestinationSelection,
  type StockId,
} from '@/domain';
import { ToastProvider } from '@/features/announcements';
import { CompareProvider } from '@/features/compare';
import { DestinationProvider } from '@/features/destination';
import { EnquiryServicesProvider, RequestDraftsProvider } from '@/features/enquiries';
import { InventoryProvider } from '@/features/inventory';
import { CurrencyProvider } from '@/features/locale';
import { WishlistProvider } from '@/features/wishlist';
import {
  createStockIdStore,
  type InventorySource,
  type QuoteService,
  type ReferenceData,
  type SourcingService,
} from '@/services';
import { StickyInsetProvider } from '@/ui';

import { createCurrencyStore, createDestinationStore } from './preferenceStores';
import { createServices, initialReferenceData, type AppServices } from './services';

/** Storage keys of the saved and compared vehicles. Only stock IDs are written under them. */
export const SELECTION_KEYS = { saved: 'carchief.saved', compare: 'carchief.compare' } as const;

export interface AppProvidersProps {
  readonly children: ReactNode;
  /** Search options, currencies, destinations and the request mode. Default: the local data, ready at once. */
  readonly referenceData?: ReferenceData | undefined;
  /** The services that `referenceData` belongs to. Default: the configured ones, without a delay. */
  readonly services?: AppServices | undefined;
  /** Replaces the inventory (tests and stories simulate latency or failure this way). */
  readonly inventorySource?: InventorySource | undefined;
  readonly initialCompare?: readonly StockId[] | undefined;
  readonly initialSaved?: readonly StockId[] | undefined;
  /** Starting destination (tests and stories). The app starts with none. */
  readonly initialDestination?: DestinationSelection | undefined;
  /** Replace one request service (tests and stories). */
  readonly quoteService?: QuoteService | undefined;
  readonly sourcingService?: SourcingService | undefined;
  /**
   * Where saved and compared stock IDs, the currency and the destination are
   * kept between page loads. The app passes the tab's session storage; tests and stories pass nothing, so
   * nothing is kept and examples never leak into each other.
   */
  readonly selectionStorage?: Storage | null | undefined;
}

/**
 * A saved ID is dropped only when a complete list shows that it left the stock.
 * An empty stock proves nothing: it can be a service that is not ready yet.
 * Otherwise every well-formed ID stays, and the lookup says what is missing.
 */
function knownStockIdRule(catalogue: ReferenceData['catalogue']): (stockId: StockId) => boolean {
  const complete = completeStockIds(catalogue);
  if (complete === null || complete.length === 0) return () => true;
  const known = new Set(complete);
  return (stockId) => known.has(stockId);
}

/** Lets React Aria links (ButtonLink) navigate through React Router without a page load. */
function RouterBridge({ children }: { readonly children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <RouterProvider
      navigate={(href) => {
        void navigate(href);
      }}
      useHref={useHref}
    >
      {children}
    </RouterProvider>
  );
}

/**
 * Shared state, split by concern: each provider owns one value and
 * re-renders only its readers. Mounted inside the router and the locale
 * provider. Order: routing bridge, sticky-surface registry, preferences, data, selections, unsent drafts, notifications.
 */
export function AppProviders({
  children,
  referenceData = initialReferenceData ?? undefined,
  services,
  inventorySource,
  initialCompare,
  initialSaved,
  initialDestination,
  quoteService,
  sourcingService,
  selectionStorage,
}: AppProvidersProps) {
  if (referenceData === undefined) {
    throw new Error('AppProviders needs reference data: load it first and pass `referenceData`.');
  }
  const { catalogue, currencies, countryCodes, ports, requestMode } = referenceData;
  const [defaults] = useState(createServices);
  const { inventory, quote, sourcing } = services ?? defaults;
  const stores = useMemo(() => {
    if (selectionStorage === undefined) return undefined;
    const isKnown = knownStockIdRule(catalogue);
    return {
      currency: createCurrencyStore(selectionStorage, currencies),
      destination: createDestinationStore(selectionStorage, { countries: countryCodes, ports }),
      saved: createStockIdStore(selectionStorage, { key: SELECTION_KEYS.saved, isKnown }),
      compare: createStockIdStore(selectionStorage, {
        key: SELECTION_KEYS.compare,
        isKnown,
        limit: COMPARE_LIMIT,
      }),
    };
  }, [selectionStorage, catalogue, currencies, countryCodes, ports]);
  return (
    <RouterBridge>
      <StickyInsetProvider>
        <CurrencyProvider currencies={currencies} store={stores?.currency}>
          <InventoryProvider source={inventorySource ?? inventory} catalogue={catalogue}>
            <DestinationProvider
              countries={countryCodes}
              ports={ports}
              initialSelection={initialDestination}
              store={stores?.destination}
            >
              <EnquiryServicesProvider
                quote={quoteService ?? quote}
                sourcing={sourcingService ?? sourcing}
                contactCountries={contactCountries}
                requestMode={requestMode}
              >
                <WishlistProvider initialSaved={initialSaved} store={stores?.saved}>
                  <CompareProvider initialSelection={initialCompare} store={stores?.compare}>
                    <RequestDraftsProvider>
                      <ToastProvider>{children}</ToastProvider>
                    </RequestDraftsProvider>
                  </CompareProvider>
                </WishlistProvider>
              </EnquiryServicesProvider>
            </DestinationProvider>
          </InventoryProvider>
        </CurrencyProvider>
      </StickyInsetProvider>
    </RouterBridge>
  );
}
