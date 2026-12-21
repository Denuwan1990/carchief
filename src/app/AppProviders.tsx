import { useMemo, type ReactNode } from 'react';
import { RouterProvider } from 'react-aria-components';
import { useHref, useNavigate } from 'react-router';

import { demoCurrencies, demoVehicles, destinationCountries, ports } from '@/data';
import { buildSearchCatalogue, COMPARE_LIMIT, type StockId } from '@/domain';
import { ToastProvider } from '@/features/announcements';
import { CompareProvider } from '@/features/compare';
import { DestinationProvider } from '@/features/destination';
import { InventoryProvider } from '@/features/inventory';
import { CurrencyProvider } from '@/features/locale';
import { WishlistProvider } from '@/features/wishlist';
import { createStockIdStore, LocalInventorySource, type InventorySource } from '@/services';
import { StickyInsetProvider } from '@/ui';

const countryCodes = destinationCountries.map((country) => country.code);
const catalogue = buildSearchCatalogue(demoVehicles);
const knownStockIds = new Set<StockId>(demoVehicles.map((vehicle) => vehicle.stockId));
const isKnown = (stockId: StockId) => knownStockIds.has(stockId);

/** Storage keys. Only stock IDs are written under them. */
export const SELECTION_KEYS = { saved: 'carchief.saved', compare: 'carchief.compare' } as const;

export interface AppProvidersProps {
  readonly children: ReactNode;
  /** Replaces the local inventory (tests and stories simulate latency or failure this way). */
  readonly inventorySource?: InventorySource | undefined;
  readonly initialCompare?: readonly StockId[] | undefined;
  readonly initialSaved?: readonly StockId[] | undefined;
  /**
   * Where saved and compared stock IDs are kept between page loads. The app
   * passes the tab's session storage; tests and stories pass nothing, so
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
 * provider. Order: routing bridge, sticky-surface registry, preferences, data, selections, notifications.
 */
export function AppProviders({
  children,
  inventorySource,
  initialCompare,
  initialSaved,
  selectionStorage,
}: AppProvidersProps) {
  const source = useMemo(() => inventorySource ?? new LocalInventorySource(), [inventorySource]);
  const stores = useMemo(
    () =>
      selectionStorage === undefined
        ? undefined
        : {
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
        <CurrencyProvider currencies={demoCurrencies}>
          <InventoryProvider source={source} catalogue={catalogue}>
            <DestinationProvider countries={countryCodes} ports={ports}>
              <WishlistProvider initialSaved={initialSaved} store={stores?.saved}>
                <CompareProvider initialSelection={initialCompare} store={stores?.compare}>
                  <ToastProvider>{children}</ToastProvider>
                </CompareProvider>
              </WishlistProvider>
            </DestinationProvider>
          </InventoryProvider>
        </CurrencyProvider>
      </StickyInsetProvider>
    </RouterBridge>
  );
}
