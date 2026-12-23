import { VehiclePrice } from '@/automotive';
import { isRepresentativePhoto, vehicleTitle, type VehicleSummary } from '@/domain';
import { ImageWithFallback, LtrIsolate } from '@/ui';

import { PhotoNote, useVehicleCardText } from '../vehicle-collection';
import styles from './Enquiry.module.css';

/** The vehicle a quote is for: photo or fallback, title, stock ID and price. */
export function VehicleSummaryPanel({
  vehicle,
  label,
}: {
  readonly vehicle: VehicleSummary;
  readonly label: string;
}) {
  const text = useVehicleCardText();
  const { image } = vehicle;
  return (
    <section className={styles.vehicle} aria-label={label}>
      <div className={styles.vehicleMedia}>
        <ImageWithFallback
          src={image?.src}
          srcSet={image?.srcSet}
          sources={image?.sources}
          sizes="8rem"
          alt={image ? text.photoAlt(vehicle) : text.photoUnavailable}
          width={image?.width ?? 800}
          height={image?.height ?? 600}
          fallbackLabel={text.photoUnavailable}
        />
      </div>
      <div className={styles.vehicleText}>
        <p className={styles.vehicleTitle}>
          <bdi>{vehicleTitle(vehicle)}</bdi>
        </p>
        <p className={styles.stockId}>
          {text.stockIdLabel} <LtrIsolate>{vehicle.stockId}</LtrIsolate>
        </p>
        <VehiclePrice price={text.price(vehicle.price)} note={text.priceNote} />
      </div>
      {isRepresentativePhoto(image) && <PhotoNote image={image} className={styles.photoNote} />}
    </section>
  );
}
