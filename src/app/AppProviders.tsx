import { useMemo, type ReactNode } from 'react';
import { RouterProvider } from 'react-aria-components';
import { useHref, useNavigate } from 'react-router';

import { contactCountries, demoCurrencies, demoVehicles, destinationCountries, ports } from '@/data';
import { buildSearchCatalogue, COMPARE_LIMIT, type DestinationSelection, type StockId } from '@/domain';
import { ToastProvider } from '@/features/announcements';
import { CompareProvider } from '@/features/compare';
import { DestinationProvider } from '@/features/destination';
import { EnquiryServicesProvider, RequestDraftsProvider } from '@/features/enquiries';
import { InventoryProvider } from '@/features/inventory';
import { CurrencyProvider } from '@/features/locale';
import { WishlistProvider } from '@/features/wishlist';
import {
  createStockIdStore,
  LocalInventorySource,
  SimulatedQuoteService,
  SimulatedSourcingService,
  type InventorySource,
  type QuoteService,
  type SourcingService,
} from '@/services';
import { StickyInsetProvider } from '@/ui';

import { createCurrencyStore, createDestinationStore } from './preferenceStores';

const countryCodes = destinationCountries.map((country) => country.code);
const catalogue = buildSearchCatalogue(demoVehicles);
const knownStockIds = new Set<StockId>(demoVehicles.map((vehicle) => vehicle.stockId));
const isKnown = (stockId: StockId) => knownStockIds.has(stockId);

/** Storage keys of the saved and compared vehicles. Only stock IDs are written under them. */
export const SELECTION_KEYS = { saved: 'carchief.saved', compare: 'carchief.compare' } as const;

export interface AppProvidersProps {
  readonly children: ReactNode;
  /** Replaces the local inventory (tests and stories simulate latency or failure this way). */
  readonly inventorySource?: InventorySource | undefined;
  readonly initialCompare?: readonly StockId[] | undefined;
  readonly initialSaved?: readonly StockId[] | undefined;
  /** Starting destination (tests and stories). The app starts with none. */
  readonly initialDestination?: DestinationSelection | undefined;
  /** Request services. Default: simulated, with no delay (the app passes a delay so sending is visible). */
  readonly quoteService?: QuoteService | undefined;
  readonly sourcingService?: SourcingService | undefined;
  /**
   * Where saved and compared stock IDs, the currency and the destination are
   * kept between page loads. The app passes the tab's session storage; tests and stories pass nothing, so
   * nothing is kept and examples never leak into each other.
   */
  readonly selectionStorage?: Storage | null | undefined;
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
  inventorySource,
  initialCompare,
  initialSaved,
  initialDestination,
  quoteService,
  sourcingService,
  selectionStorage,
}: AppProvidersProps) {
  const source = useMemo(() => inventorySource ?? new LocalInventorySource(), [inventorySource]);
  const quote = useMemo(() => quoteService ?? new SimulatedQuoteService(), [quoteService]);
  const sourcing = useMemo(() => sourcingService ?? new SimulatedSourcingService(), [sourcingService]);
  const stores = useMemo(
    () =>
      selectionStorage === undefined
        ? undefined
        : {
            currency: createCurrencyStore(selectionStorage),
            destination: createDestinationStore(selectionStorage),
            saved: createStockIdStore(selectionStorage, { key: SELECTION_KEYS.saved, isKnown }),
            compare: createStockIdStore(selectionStorage, {
              key: SELECTION_KEYS.compare,
              isKnown,
              limit: COMPARE_LIMIT,
            }),
          },
    [selectionStorage],
  );
  return (
    <RouterBridge>
      <StickyInsetProvider>
        <CurrencyProvider currencies={demoCurrencies} store={stores?.currency}>
          <InventoryProvider source={source} catalogue={catalogue}>
            <DestinationProvider
              countries={countryCodes}
              ports={ports}
              initialSelection={initialDestination}
              store={stores?.destination}
            >
              <EnquiryServicesProvider quote={quote} sourcing={sourcing} contactCountries={contactCountries}>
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
