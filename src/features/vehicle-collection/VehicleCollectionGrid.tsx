import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';

import { CompareButton, VehicleCard, VehicleGrid, WishlistButton } from '@/automotive';
import { COMPARE_LIMIT, type CompareOutcome, type StockId, type VehicleSummary } from '@/domain';

import { useCompare } from '../compare';
import { useWishlist, type WishlistOutcome } from '../wishlist';
import { vehicleMessages } from './messages';
import { useUntilNavigation } from './useUntilNavigation';
import { useVehicleCardText } from './useVehicleCardText';
import { VehiclePreviewDialog } from './VehiclePreviewDialog';

type GridName =
  | { readonly label: string; readonly labelledBy?: undefined }
  | { readonly labelledBy: string; readonly label?: undefined };

export type VehicleCollectionGridProps = GridName & {
  readonly vehicles: readonly VehicleSummary[];
  readonly layout?: 'standard' | 'premium' | undefined;
  readonly headingLevel?: 2 | 3 | 4 | undefined;
  readonly isLoading?: boolean | undefined;
  /** Details URL per vehicle (optional vehicle overview). Without it, the title opens a preview dialog. */
  readonly getHref?: ((vehicle: VehicleSummary) => string) | undefined;
  /** Destination estimate per vehicle, supplied by the destination feature. */
  readonly renderEstimate?: ((vehicle: VehicleSummary) => ReactNode) | undefined;
  /** Lets the page announce "Saved" or "Comparison is full" through its status messages. */
  readonly onSaveOutcome?: ((outcome: WishlistOutcome, vehicle: VehicleSummary) => void) | undefined;
  readonly onCompareOutcome?: ((outcome: CompareOutcome, vehicle: VehicleSummary) => void) | undefined;
  /** Runs just before the vehicle preview opens. */
  readonly onPreview?: (() => void) | undefined;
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
  onPreview,
  ...name
}: VehicleCollectionGridProps) {
  const intl = useIntl();
  const text = useVehicleCardText();
  const wishlist = useWishlist();
  const compare = useCompare();
  const limitMessage = intl.formatMessage(vehicleMessages.compareLimit, { limit: COMPARE_LIMIT });
  const [previewId, setPreviewId] = useUntilNavigation<StockId>();
  // Looked up in the current list, so a preview closes if its vehicle leaves the list.
  const previewed = vehicles.find((vehicle) => vehicle.stockId === previewId) ?? null;

  const toggleSave = (vehicle: VehicleSummary) => {
    // Toggle first: an optional call would skip its arguments when no listener is given.
    const outcome = wishlist.toggle(vehicle.stockId);
    onSaveOutcome?.(outcome, vehicle);
  };
  const toggleCompare = (vehicle: VehicleSummary) => {
    const outcome = compare.toggle(vehicle.stockId);
    onCompareOutcome?.(outcome, vehicle);
  };
  const compareLimitFor = (stockId: StockId) =>
    compare.statusOf(stockId) === 'limitReached' ? limitMessage : undefined;

  return (
    <>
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
            onOpenDetails={
              getHref
                ? undefined
                : (stockId) => {
                    onPreview?.();
                    setPreviewId(stockId);
                  }
            }
            estimate={renderEstimate?.(vehicle)}
            isSaved={wishlist.isSaved(vehicle.stockId)}
            isCompared={compare.statusOf(vehicle.stockId) === 'selected'}
            compareLimitMessage={compareLimitFor(vehicle.stockId)}
            onToggleSave={() => {
              toggleSave(vehicle);
            }}
            onToggleCompare={() => {
              toggleCompare(vehicle);
            }}
            onNotify={onNotify}
          />
        )}
      />
      <VehiclePreviewDialog
        vehicle={previewed}
        onClose={() => {
          setPreviewId(null);
        }}
        estimate={previewed ? renderEstimate?.(previewed) : undefined}
        actions={
          previewed && (
            <>
              <WishlistButton
                variant="inline"
                label={text.saveName(previewed)}
                isSaved={wishlist.isSaved(previewed.stockId)}
                onToggle={() => {
                  toggleSave(previewed);
                }}
              />
              <CompareButton
                label={text.compare}
                accessibleName={text.compareName(previewed)}
                isCompared={compare.statusOf(previewed.stockId) === 'selected'}
                limitMessage={compareLimitFor(previewed.stockId)}
                onToggle={() => {
                  toggleCompare(previewed);
                }}
              />
            </>
          )
        }
      />
    </>
  );
}
