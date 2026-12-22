import type { ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import styles from './FieldRow.module.css';

export type FieldRowColumns = 'equal' | 'narrow-wide';

export interface FieldRowProps {
  /** Two fields that belong together: TextField, Select (stacked label) or Combobox. */
  readonly children: ReactNode;
  /** `equal` (default) for a pair such as make and model; `narrow-wide` for a short field before a long one. */
  readonly columns?: FieldRowColumns | undefined;
  readonly className?: string | undefined;
}

/**
 * Two related fields side by side from 48em, stacked below. The fields share
 * grid rows for the label, hint, control and message, so the controls stay on
 * one line whichever field has a hint, an error or a label that wraps. It is
 * layout only: group related fields with a fieldset when they need a name.
 */
export function FieldRow({ children, columns = 'equal', className }: FieldRowProps) {
  return (
    <div className={cx(styles.row, className)} data-columns={columns}>
      {children}
    </div>
  );
}
