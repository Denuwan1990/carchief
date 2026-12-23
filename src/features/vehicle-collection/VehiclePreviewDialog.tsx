import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';

import { VehiclePreview, VehiclePrice } from '@/automotive';
import { vehicleTitle, type VehicleSummary } from '@/domain';
import { ButtonLink, Dialog, LtrIsolate } from '@/ui';

import { PhotoNote } from './PhotoNote';
import styles from './VehiclePreviewDialog.module.css';
import { vehicleMessages as m } from './messages';
import { useVehicleCardText } from './useVehicleCardText';
import { useVehicleDetails } from './useVehicleDetails';

export interface VehiclePreviewDialogProps {
  /** The vehicle to preview; null keeps the dialog closed. */
  readonly vehicle: VehicleSummary | null;
  readonly onClose: () => void;
  /** Shipping line for the shared destination. */
  readonly estimate?: ReactNode;
  /** Save and compare controls for this vehicle. */
  readonly actions?: ReactNode;
}

/** Only a vehicle in stock can be quoted: a reserved or sold one leads to a similar car. */
export function isQuotable(vehicle: VehicleSummary): boolean {
  return vehicle.availability === 'inStock';
}

/** The quote page for exactly this vehicle. */
export function vehicleQuoteHref(vehicle: VehicleSummary): string {
  return `/quote?stock=${encodeURIComponent(vehicle.stockId)}`;
}

/** Search link for the guided sourcing request, prefilled from a vehicle that cannot be quoted. */
export function similarCarHref(vehicle: VehicleSummary): string {
  const params = new URLSearchParams({ make: vehicle.make, model: vehicle.model, body: vehicle.bodyType });
  return `/find-a-car?${params.toString()}`;
}

/**
 * Compact vehicle preview in a dialog. An in-stock vehicle offers a quote for
 * this stock ID; a reserved or unavailable one offers a similar car or a
 * general quote instead, so nobody asks for a price on a car they cannot buy.
 */
export function VehiclePreviewDialog({ vehicle, onClose, estimate, actions }: VehiclePreviewDialogProps) {
  const intl = useIntl();
  const text = useVehicleCardText();
  const details = useVehicleDetails();
  if (vehicle === null) return null;

  const names = { title: vehicleTitle(vehicle), stockId: vehicle.stockId };
  const canQuote = isQuotable(vehicle);

  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      size="lg"
      title={names.title}
      closeLabel={intl.formatMessage(m.previewClose)}
      description={
        <>
          {text.stockIdLabel} <LtrIsolate>{vehicle.stockId}</LtrIsolate>
        </>
      }
      footer={
        <div className={styles.footer}>
          <div className={styles.price}>
            <VehiclePrice price={text.price(vehicle.price)} note={text.priceNote} />
            {estimate && <p className={styles.estimate}>{estimate}</p>}
          </div>
          {canQuote ? (
            <ButtonLink
              href={vehicleQuoteHref(vehicle)}
              endIcon={ArrowRight}
              accessibleName={intl.formatMessage(m.previewQuoteName, names)}
            >
              {intl.formatMessage(m.previewQuote)}
            </ButtonLink>
          ) : (
            <div className={styles.alternatives}>
              <ButtonLink href={similarCarHref(vehicle)}>{intl.formatMessage(m.findSimilar)}</ButtonLink>
              <ButtonLink variant="outline" href="/quote">
                {intl.formatMessage(m.generalQuote)}
              </ButtonLink>
            </div>
          )}
        </div>
      }
    >
      <VehiclePreview
        vehicle={vehicle}
        text={text}
        details={details(vehicle)}
        photoNote={vehicle.image && <PhotoNote image={vehicle.image} className={styles.photoNote} />}
      >
        {!canQuote && (
          <p className={styles.notice}>
            {intl.formatMessage(m.previewNotQuotable, { availability: vehicle.availability })}
          </p>
        )}
        {actions && <div className={styles.actions}>{actions}</div>}
      </VehiclePreview>
    </Dialog>
  );
}
