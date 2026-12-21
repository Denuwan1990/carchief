import type { ReactNode } from 'react';

import type { VehicleSummary } from '@/domain';
import { CardGrid, CardGridItem } from '@/ui';

import { VehicleCardSkeleton } from '../VehicleCard';
import styles from './VehicleGrid.module.css';

type GridName =
  | { readonly label: string; readonly labelledBy?: undefined }
  | { readonly labelledBy: string; readonly label?: undefined };

export type VehicleGridProps = GridName & {
  readonly vehicles: readonly VehicleSummary[];
  /** Renders one card. Items are keyed by stock ID here, never by index or title. */
  readonly renderCard: (vehicle: VehicleSummary) => ReactNode;
  readonly isLoading?: boolean | undefined;
  /** Announced while loading, for example "Loading vehicles". */
  readonly loadingLabel: string;
  readonly skeletonCount?: number | undefined;
  readonly layout?: 'standard' | 'premium' | undefined;
};

/** Responsive list of vehicle cards (4, 3, 2 or 1 per row) with a loading state. */
export function VehicleGrid({
  vehicles,
  renderCard,
  isLoading = false,
  loadingLabel,
  skeletonCount = 4,
  layout = 'standard',
  ...name
}: VehicleGridProps) {
  const gridName = name.labelledBy === undefined ? { label: name.label } : { labelledBy: name.labelledBy };
  return (
    <div className={styles.vehicleGrid}>
      <p role="status" className="cc-visually-hidden">
        {isLoading ? loadingLabel : ''}
      </p>
      <CardGrid {...gridName} isBusy={isLoading}>
        {isLoading
          ? Array.from({ length: skeletonCount }, (_, position) => (
              // Placeholders have no identity; their position is the only stable key.
              <CardGridItem key={`placeholder-${String(position)}`}>
                <VehicleCardSkeleton layout={layout} />
              </CardGridItem>
            ))
          : vehicles.map((vehicle) => (
              <CardGridItem key={vehicle.stockId}>{renderCard(vehicle)}</CardGridItem>
            ))}
      </CardGrid>
    </div>
  );
}
