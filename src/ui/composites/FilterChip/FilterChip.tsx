import { X } from 'lucide-react';
import type { ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '@/ui/primitives/Icon';
import styles from './FilterChip.module.css';

export interface FilterChipProps {
  /** Visible filter text, for example "Make: Toyota". */
  readonly label: ReactNode;
  /** Full accessible name of the remove button, for example "Remove filter Make: Toyota". */
  readonly removeLabel: string;
  readonly onRemove: () => void;
  readonly className?: string | undefined;
}

/**
 * An applied filter with a remove button. The label is plain text and the
 * remove button is the only tab stop. The owner removes the chip and should
 * then move focus to a sensible place, such as the next chip or the list heading.
 */
export function FilterChip({ label, removeLabel, onRemove, className }: FilterChipProps) {
  return (
    <span className={cx(styles.chip, className)}>
      <span className={styles.label}>{label}</span>
      <button type="button" className={styles.remove} aria-label={removeLabel} onClick={onRemove}>
        <Icon icon={X} size={16} />
      </button>
    </span>
  );
}
