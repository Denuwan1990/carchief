import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '@/ui/primitives/Icon';
import styles from './EmptyState.module.css';

export type EmptyStateHeadingLevel = 2 | 3 | 4;

export interface EmptyStateProps {
  /** What is empty, in plain words, for example "No vehicles match your filters". */
  readonly title: ReactNode;
  /** Heading level of the title. Defaults to 2. */
  readonly headingLevel?: EmptyStateHeadingLevel | undefined;
  /** Why it is empty and what the visitor can do next. */
  readonly description?: ReactNode;
  /** Decorative illustration icon. */
  readonly icon?: LucideIcon | undefined;
  /** Recovery actions, normally CarChief `Button`s (one secondary, one text). */
  readonly actions?: ReactNode;
  readonly className?: string | undefined;
}

/**
 * A successful result with nothing to show (no search results, an empty
 * shortlist). Load failures use `ErrorState` instead.
 */
export function EmptyState({
  title,
  headingLevel = 2,
  description,
  icon,
  actions,
  className,
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div className={cx(styles.emptyState, className)}>
      {icon !== undefined && (
        <span className={styles.iconWrap}>
          <Icon icon={icon} size={32} />
        </span>
      )}
      <Heading className={styles.title}>{title}</Heading>
      {description !== undefined && description !== null && (
        <div className={styles.description}>{description}</div>
      )}
      {actions !== undefined && actions !== null && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
