import { LtrIsolate, VisuallyHidden } from '@/ui';

import { DemoLabel } from '../DemoLabel';
import styles from './VehiclePrice.module.css';

/**
 * A price already formatted for the reader's language and currency. The
 * domain decides the kind (a price on request is a message, never 0); the
 * feature layer formats the numbers.
 */
export type VehiclePriceDisplay =
  | { readonly kind: 'amount'; readonly amount: string }
  | {
      readonly kind: 'discounted';
      readonly amount: string;
      readonly previous: string;
      /** Announced before the struck-through amount, for example "Previous price". */
      readonly previousLabel: string;
      readonly saving?: string | undefined;
    }
  | { readonly kind: 'message'; readonly text: string };

export interface VehiclePriceProps {
  readonly price: VehiclePriceDisplay;
  /** Demonstration label shown under the price. */
  readonly note?: string | undefined;
}

/** Vehicle price with its known, discounted and on-request states. */
export function VehiclePrice({ price, note }: VehiclePriceProps) {
  return (
    <div className={styles.vehiclePrice} data-kind={price.kind}>
      {price.kind === 'message' ? (
        <p className={styles.message}>{price.text}</p>
      ) : (
        <p className={styles.amountRow}>
          {price.kind === 'discounted' && (
            <s className={styles.previous}>
              <VisuallyHidden>{price.previousLabel}</VisuallyHidden> <LtrIsolate>{price.previous}</LtrIsolate>
            </s>
          )}
          <LtrIsolate className={styles.amount}>{price.amount}</LtrIsolate>
        </p>
      )}
      {price.kind === 'discounted' && price.saving && <p className={styles.saving}>{price.saving}</p>}
      {note && <DemoLabel>{note}</DemoLabel>}
    </div>
  );
}
