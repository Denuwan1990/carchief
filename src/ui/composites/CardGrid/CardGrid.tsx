import type { ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import styles from './CardGrid.module.css';

type CardGridLabelling =
  | {
      /** Accessible name of the list when there is no visible heading, for example "Featured vehicles". */
      readonly label: string;
      readonly labelledBy?: never;
    }
  | {
      /** The `id` of the visible heading that names the list (preferred). */
      readonly labelledBy: string;
      readonly label?: never;
    };

export type CardGridProps = CardGridLabelling & {
  /** `CardGridItem` elements, one per card. */
  readonly children: ReactNode;
  /** Set while results refresh; exposes `aria-busy` so screen readers wait for the update. */
  readonly isBusy?: boolean | undefined;
  readonly className?: string | undefined;
};

export interface CardGridItemProps {
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

/**
 * Responsive list of cards: one column on phones, two from 48em, three from
 * 64em and four from 80em (the `--cc-layout-cards-per-row` token). Cards in
 * a row stretch to the same height.
 */
export function CardGrid({ label, labelledBy, children, isBusy = false, className }: CardGridProps) {
  return (
    <ul
      className={cx(styles.cardGrid, className)}
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-busy={isBusy || undefined}
    >
      {children}
    </ul>
  );
}

/** One cell of a `CardGrid`; its single child stretches to fill the row height. */
export function CardGridItem({ children, className }: CardGridItemProps) {
  return <li className={cx(styles.item, className)}>{children}</li>;
}
