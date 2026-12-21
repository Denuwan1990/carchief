import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '../Icon';
import styles from './Badge.module.css';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'brand';

export interface BadgeProps {
  /** Status text, for example "In stock" or "Reserved". The text carries the meaning, never the colour alone. */
  readonly children: ReactNode;
  /** Colour family from the status tokens. `brand` is red text on a white chip for promotional labels. */
  readonly tone?: BadgeTone | undefined;
  /** Decorative icon before the text (16 px). */
  readonly icon?: LucideIcon | undefined;
  readonly className?: string | undefined;
}

/** Small non-interactive status label with text, an optional decorative icon and a tone. */
export function Badge({ children, tone = 'neutral', icon, className }: BadgeProps) {
  return (
    <span className={cx(styles.badge, className)} data-tone={tone}>
      {icon && <Icon icon={icon} size={16} />}
      <span className={styles.text}>{children}</span>
    </span>
  );
}
