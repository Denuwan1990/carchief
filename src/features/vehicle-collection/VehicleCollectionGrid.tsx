import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';

import { VehicleCard, VehicleGrid } from '@/automotive';
import { COMPARE_LIMIT, type CompareOutcome, type StockId, type VehicleSummary } from '@/domain';

import { useCompare } from '../compare';
import { useWishlist, type WishlistOutcome } from '../wishlist';
import { vehicleMessages } from './messages';
import { useVehicleCardText } from './useVehicleCardText';

type GridName =
  | { readonly label: string; readonly labelledBy?: undefined }
  | { readonly labelledBy: string; readonly label?: undefined };

export type VehicleCollectionGridProps = GridName & {
  readonly vehicles: readonly VehicleSummary[];
  readonly layout?: 'standard' | 'premium' | undefined;
  readonly headingLevel?: 2 | 3 | 4 | undefined;
  readonly isLoading?: boolean | undefined;
  /** Details URL per vehicle (optional vehicle overview). */
  readonly getHref?: ((vehicle: VehicleSummary) => string) | undefined;
  /** Destination estimate per vehicle, supplied by the destination feature. */
  readonly renderEstimate?: ((vehicle: VehicleSummary) => ReactNode) | undefined;
  /** Lets the page announce "Saved" or "Comparison is full" through its status messages. */
  readonly onSaveOutcome?: ((outcome: WishlistOutcome, vehicle: VehicleSummary) => void) | undefined;
  readonly onCompareOutcome?: ((outcome: CompareOutcome, vehicle: VehicleSummary) => void) | undefined;
  readonly onNotify?: ((stockId: StockId) => void) | undefined;
};

/**
 * Connects vehicle cards to the shared wishlist, comparison, language and
 * currency. Every homepage collection and the search results use this one
 * component with different props.
 */
export function VehicleCollectionGrid({
  vehicles,
  layout = 'standard',
  headingLevel = 3,
  isLoading = false,
  getHref,
  renderEstimate,
  onSaveOutcome,
  onCompareOutcome,
  onNotify,
  ...name
}: VehicleCollectionGridProps) {
  const intl = useIntl();
  const text = useVehicleCardText();
  const wishlist = useWishlist();
  const compare = useCompare();
  const limitMessage = intl.formatMessage(vehicleMessages.compareLimit, { limit: COMPARE_LIMIT });

  return (
    <VehicleGrid
      {...name}
      vehicles={vehicles}
      isLoading={isLoading}
      layout={layout}
      loadingLabel={intl.formatMessage(vehicleMessages.loading)}
      renderCard={(vehicle) => (
        <VehicleCard
          vehicle={vehicle}
          text={text}
          layout={layout}
          headingLevel={headingLevel}
          href={getHref?.(vehicle)}
          estimate={renderEstimate?.(vehicle)}
          isSaved={wishlist.isSaved(vehicle.stockId)}
          isCompared={compare.statusOf(vehicle.stockId) === 'selected'}
          compareLimitMessage={
            compare.statusOf(vehicle.stockId) === 'limitReached' ? limitMessage : undefined
          }
          onToggleSave={(stockId) => {
            // Toggle first: an optional call would skip its arguments when no listener is given.
            const outcome = wishlist.toggle(stockId);
            onSaveOutcome?.(outcome, vehicle);
          }}
          onToggleCompare={(stockId) => {
            const outcome = compare.toggle(stockId);
            onCompareOutcome?.(outcome, vehicle);
          }}
          onNotify={onNotify}
        />
      )}
    />
  );
}
