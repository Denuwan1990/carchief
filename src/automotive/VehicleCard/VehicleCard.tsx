import { BellRing } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import {
  deriveVehicleStatus,
  isRepresentativePhoto,
  type PriceState,
  type StockId,
  type VehicleStatus,
  type VehicleSummary,
} from '@/domain';
import { Button, ImageWithFallback, LtrIsolate } from '@/ui';

import { CompareButton } from '../CompareButton';
import { VehiclePrice, type VehiclePriceDisplay } from '../VehiclePrice';
import { VehicleSpecifications, type VehicleSpecificationItem } from '../VehicleSpecifications';
import { VehicleStatusBadge } from '../VehicleStatusBadge';
import { WishlistButton } from '../WishlistButton';
import styles from './VehicleCard.module.css';

/**
 * Translated text and formatters for a card. Built once per collection by the
 * feature layer (from the message catalogues and the selected currency), so
 * the card itself holds no strings and no locale logic.
 */
export interface VehicleCardText {
  readonly stockIdLabel: string;
  readonly photoUnavailable: string;
  /** Visible label on a photograph of the same model, for example "Representative photo". */
  readonly representativePhoto: string;
  /** Text alternative of the photograph. It also says when the photograph is representative. */
  readonly photoAlt: (vehicle: VehicleSummary) => string;
  /** Visible compare label, for example "Compare". */
  readonly compare: string;
  readonly notify: string;
  /** Demonstration label under the price. */
  readonly priceNote: string;
  readonly specificationsLabel: string;
  readonly statusLabel: (status: VehicleStatus) => string;
  readonly price: (price: PriceState) => VehiclePriceDisplay;
  readonly specifications: (vehicle: VehicleSummary) => readonly VehicleSpecificationItem[];
  /** Constant names that include the title and stock ID, so same-named vehicles stay distinguishable. */
  readonly saveName: (vehicle: VehicleSummary) => string;
  readonly compareName: (vehicle: VehicleSummary) => string;
  readonly notifyName: (vehicle: VehicleSummary) => string;
  /** Name of the title button that opens details; starts with the visible title (label in name). */
  readonly detailsName: (vehicle: VehicleSummary) => string;
}

export interface VehicleCardProps {
  readonly vehicle: VehicleSummary;
  readonly text: VehicleCardText;
  /** `premium` is used on the dark premium band; colours follow the surface automatically. */
  readonly layout?: 'standard' | 'premium' | undefined;
  /** Follows the section outline: 3 under a section h2, 2 when cards are top-level. */
  readonly headingLevel?: 2 | 3 | 4 | undefined;
  /** Details URL. When omitted the title is plain text. */
  readonly href?: string | undefined;
  /** Opens a details preview from the title (a button). Takes precedence over `href`. */
  readonly onOpenDetails?: ((stockId: StockId) => void) | undefined;
  /** Destination-specific estimate (a slot, so the card knows nothing about ports). */
  readonly estimate?: ReactNode;
  readonly isSaved: boolean;
  readonly isCompared: boolean;
  /** Set when the comparison is full; shown under the compare button. */
  readonly compareLimitMessage?: string | undefined;
  /** Load the photograph eagerly for cards in the first viewport. */
  readonly imageLoading?: 'lazy' | 'eager' | undefined;
  readonly onToggleSave: (stockId: StockId) => void;
  readonly onToggleCompare: (stockId: StockId) => void;
  /** Offered only for reserved vehicles. */
  readonly onNotify?: ((stockId: StockId) => void) | undefined;
}

/**
 * The title as text, with the model kept on one line so a name such as
 * "CX-5" never breaks at its hyphen. Reads the same as `vehicleTitle`.
 */
function VehicleTitleText({ vehicle }: { readonly vehicle: VehicleSummary }) {
  const { year, make, model, variant } = vehicle;
  const lead = `${String(year)} ${make} `;
  const trail = variant === undefined || variant === '' ? '' : ` ${variant}`;
  // bdi isolates the (usually Latin) title, so the heading still aligns with the card in right-to-left.
  return (
    <bdi>
      {lead}
      <span className={styles.nowrap} data-nowrap="">
        {model}
      </span>
      {trail}
    </bdi>
  );
}

/** One vehicle summary, reused by Latest Arrivals, Premium, Recommended and Search results. */
export function VehicleCard({
  vehicle,
  text,
  layout = 'standard',
  headingLevel = 3,
  href,
  onOpenDetails,
  estimate,
  isSaved,
  isCompared,
  compareLimitMessage,
  imageLoading = 'lazy',
  onToggleSave,
  onToggleCompare,
  onNotify,
}: VehicleCardProps) {
  const titleId = useId();
  const Heading = `h${String(headingLevel)}` as 'h2' | 'h3' | 'h4';
  const status = deriveVehicleStatus(vehicle);
  const { stockId, image } = vehicle;

  return (
    <article className={styles.card} data-layout={layout} aria-labelledby={titleId}>
      <div className={styles.media}>
        <ImageWithFallback
          src={image?.src}
          srcSet={image?.srcSet}
          sources={image?.sources}
          sizes="(width >= 80em) 296px, (width >= 64em) 33vw, (width >= 48em) 50vw, 100vw"
          // A vehicle photo is never decorative: without one, the visible fallback text stays exposed.
          alt={image ? text.photoAlt(vehicle) : text.photoUnavailable}
          width={image?.width ?? 800}
          height={image?.height ?? 600}
          loading={imageLoading}
          fallbackLabel={text.photoUnavailable}
        />
        <div className={styles.status}>
          <VehicleStatusBadge status={status} label={text.statusLabel(status)} />
        </div>
        {isRepresentativePhoto(image) && (
          // The text alternative already says this, so assistive technology hears it once.
          <p className={styles.photoLabel} aria-hidden="true">
            {text.representativePhoto}
          </p>
        )}
        <div className={styles.save}>
          <WishlistButton
            label={text.saveName(vehicle)}
            isSaved={isSaved}
            onToggle={() => {
              onToggleSave(stockId);
            }}
          />
        </div>
      </div>
      <div className={styles.body}>
        <Heading id={titleId} className={styles.title}>
          {onOpenDetails ? (
            <button
              type="button"
              className={styles.titleButton}
              aria-label={text.detailsName(vehicle)}
              onClick={(event) => {
                // Safari does not focus a button when it is clicked. The preview returns focus to this one.
                event.currentTarget.focus({ preventScroll: true });
                onOpenDetails(stockId);
              }}
            >
              <VehicleTitleText vehicle={vehicle} />
            </button>
          ) : href ? (
            <a href={href}>
              <VehicleTitleText vehicle={vehicle} />
            </a>
          ) : (
            <VehicleTitleText vehicle={vehicle} />
          )}
        </Heading>
        <p className={styles.stockId}>
          {text.stockIdLabel} <LtrIsolate>{stockId}</LtrIsolate>
        </p>
        <VehicleSpecifications items={text.specifications(vehicle)} label={text.specificationsLabel} />
        <div className={styles.price}>
          <VehiclePrice price={text.price(vehicle.price)} note={text.priceNote} />
        </div>
        {estimate && <div className={styles.estimate}>{estimate}</div>}
        <div className={styles.actions}>
          <CompareButton
            label={text.compare}
            accessibleName={text.compareName(vehicle)}
            isCompared={isCompared}
            limitMessage={compareLimitMessage}
            onToggle={() => {
              onToggleCompare(stockId);
            }}
          />
          {status === 'reserved' && onNotify && (
            <Button
              variant="text"
              size="sm"
              startIcon={BellRing}
              accessibleName={text.notifyName(vehicle)}
              onPress={() => {
                onNotify(stockId);
              }}
            >
              {text.notify}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
