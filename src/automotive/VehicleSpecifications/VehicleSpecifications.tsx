import { cx } from '@/ui';

import styles from './VehicleSpecifications.module.css';

export interface VehicleSpecificationItem {
  readonly id: string;
  /** Term, for example "Mileage". Visually hidden in the compact variant, always available to screen readers. */
  readonly label: string;
  /** Formatted value, for example "41,200 km". */
  readonly value: string;
}

export interface VehicleSpecificationsProps {
  readonly items: readonly VehicleSpecificationItem[];
  /** `compact` for cards (values in a row), `full` for details (label and value pairs). */
  readonly variant?: 'compact' | 'full' | undefined;
  /** Accessible name of the list, for example "Key specifications". */
  readonly label?: string | undefined;
}

/** Vehicle specifications as a description list with tabular numbers. */
export function VehicleSpecifications({ items, variant = 'compact', label }: VehicleSpecificationsProps) {
  return (
    <dl className={styles.list} data-variant={variant} aria-label={label}>
      {items.map((item) => (
        <div key={item.id} className={styles.item}>
          <dt className={cx(styles.term, variant === 'compact' && 'cc-visually-hidden')}>{item.label}</dt>
          <dd className={styles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
