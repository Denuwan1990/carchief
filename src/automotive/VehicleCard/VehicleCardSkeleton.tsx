import { Skeleton } from '@/ui';

import styles from './VehicleCard.module.css';

export interface VehicleCardSkeletonProps {
  readonly layout?: 'standard' | 'premium' | undefined;
}

/** Placeholder with the card's proportions while vehicles load. Decorative: the grid announces loading. */
export function VehicleCardSkeleton({ layout = 'standard' }: VehicleCardSkeletonProps) {
  return (
    <div className={styles.card} data-layout={layout} aria-hidden="true">
      <Skeleton ratio="4 / 3" />
      <div className={styles.body}>
        <Skeleton shape="text" inlineSize="80%" />
        <Skeleton shape="text" inlineSize="40%" />
        <Skeleton shape="text" inlineSize="90%" />
        <Skeleton shape="text" inlineSize="50%" blockSize="1.75rem" />
        <Skeleton blockSize="2.5rem" />
      </div>
    </div>
  );
}
