import {
  CircleCheck,
  CircleExclamationPoint,
  Info,
  TriangleExclamationPoint,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '@/ui/primitives/Icon';
import styles from './Alert.module.css';

export type AlertTone = 'error' | 'warning' | 'info' | 'success' | 'neutral';
export type AlertHeadingLevel = 2 | 3 | 4;

export interface AlertProps {
  /** Status tone. Each tone pairs its colour with a distinct icon shape, so meaning never relies on colour alone. */
  readonly tone?: AlertTone | undefined;
  /** Short heading, for example "Shipping schedule changed". */
  readonly title?: ReactNode;
  /** Heading level of the title, chosen to fit the page outline. Defaults to 3. */
  readonly headingLevel?: AlertHeadingLevel | undefined;
  /** The message. Say what happened and what to do next. */
  readonly children: ReactNode;
  /** Optional action, normally a CarChief `Button` with the `text` or `secondary` variant. */
  readonly action?: ReactNode;
  /**
   * Only for time-critical messages that must interrupt (for example a failed
   * submission). Adds `role="alert"`; otherwise the alert has no live role and
   * is read in page order.
   */
  readonly isUrgent?: boolean | undefined;
  readonly className?: string | undefined;
}

const TONE_ICONS: Readonly<Record<AlertTone, LucideIcon>> = {
  error: CircleExclamationPoint,
  warning: TriangleExclamationPoint,
  info: Info,
  success: CircleCheck,
  neutral: Info,
};

/** Inline status message with a tone, an icon, an optional heading and an optional action. */
export function Alert({
  tone = 'info',
  title,
  headingLevel = 3,
  children,
  action,
  isUrgent = false,
  className,
}: AlertProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div className={cx(styles.alert, className)} data-tone={tone} role={isUrgent ? 'alert' : undefined}>
      <Icon icon={TONE_ICONS[tone]} size={20} className={styles.icon} />
      <div className={styles.content}>
        {title !== undefined && title !== null && <Heading className={styles.title}>{title}</Heading>}
        <div className={styles.body}>{children}</div>
        {action !== undefined && action !== null && <div className={styles.action}>{action}</div>}
      </div>
    </div>
  );
}
