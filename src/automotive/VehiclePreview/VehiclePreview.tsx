import type { ReactNode } from 'react';

import { deriveVehicleStatus, isRepresentativePhoto, type VehicleSummary } from '@/domain';
import { ImageWithFallback } from '@/ui';

import type { VehicleCardText } from '../VehicleCard';
import { VehicleSpecifications, type VehicleSpecificationItem } from '../VehicleSpecifications';
import { VehicleStatusBadge } from '../VehicleStatusBadge';
import styles from './VehiclePreview.module.css';

export interface VehiclePreviewProps {
  readonly vehicle: VehicleSummary;
  /** The same text a card uses (photo fallback, status and list labels). */
  readonly text: Pick<
    VehicleCardText,
    'photoUnavailable' | 'photoAlt' | 'statusLabel' | 'specificationsLabel'
  >;
  /** Every detail as a labelled pair. A missing value is passed as "Not stated", never left out silently. */
  readonly details: readonly VehicleSpecificationItem[];
  /** Says that the photograph is representative. Shown only with a photograph that does not show the vehicle itself. */
  readonly photoNote?: ReactNode;
  /** Actions and notes under the details, for example save and compare. */
  readonly children?: ReactNode;
}

/**
 * Compact vehicle preview: photograph or labelled fallback, status and the
 * full details. Price and the next step are supplied by the caller (normally
 * a dialog footer), so this component holds no strings and no routing.
 */
export function VehiclePreview({ vehicle, text, details, photoNote, children }: VehiclePreviewProps) {
  const status = deriveVehicleStatus(vehicle);
  const { image } = vehicle;
  return (
    <div className={styles.preview}>
      <div className={styles.figure}>
        <div className={styles.media}>
          <ImageWithFallback
            src={image?.src}
            srcSet={image?.srcSet}
            sources={image?.sources}
            sizes="(width >= 48em) 24rem, 100vw"
            alt={image ? text.photoAlt(vehicle) : text.photoUnavailable}
            width={image?.width ?? 800}
            height={image?.height ?? 600}
            loading="eager"
            fallbackLabel={text.photoUnavailable}
          />
          <div className={styles.status}>
            <VehicleStatusBadge status={status} label={text.statusLabel(status)} />
          </div>
        </div>
        {isRepresentativePhoto(image) && photoNote && <div className={styles.photoNote}>{photoNote}</div>}
      </div>
      <div className={styles.details}>
        <VehicleSpecifications items={details} variant="full" label={text.specificationsLabel} />
        {children}
      </div>
    </div>
  );
}
