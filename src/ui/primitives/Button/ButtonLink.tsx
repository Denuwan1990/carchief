import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link as AriaLink } from 'react-aria-components';

import { cx } from '@/ui/internal/cx';
import { Icon } from '../Icon';
import styles from './Button.module.css';
import type { ButtonSize, ButtonVariant } from './Button';

export interface ButtonLinkProps {
  /** Visible label. Say where the link goes ("Browse stock"), not "Click here". */
  readonly children: ReactNode;
  /** Destination. Client-side routing comes from the app's React Aria RouterProvider. */
  readonly href: string;
  readonly variant?: ButtonVariant | undefined;
  readonly size?: ButtonSize | undefined;
  readonly startIcon?: LucideIcon | undefined;
  /** Directional icons mirror in right-to-left text. */
  readonly endIcon?: LucideIcon | undefined;
  readonly fullWidth?: boolean | undefined;
  /** Overrides the accessible name; it must start with the visible label (WCAG 2.5.3). */
  readonly accessibleName?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * A navigation link that looks like a button. Use it when the action goes
 * somewhere (a section, a search, a page); use Button when it does something
 * on the current page. Keeps semantic links.
 */
export function ButtonLink({
  children,
  href,
  variant = 'primary',
  size = 'md',
  startIcon,
  endIcon,
  fullWidth = false,
  accessibleName,
  className,
}: ButtonLinkProps) {
  return (
    <AriaLink
      href={href}
      className={cx(styles.button, className)}
      data-variant={variant}
      data-size={size}
      data-full-width={fullWidth || undefined}
      {...(accessibleName === undefined ? {} : { 'aria-label': accessibleName })}
    >
      {startIcon && <Icon icon={startIcon} size={20} />}
      <span className={styles.label}>{children}</span>
      {endIcon && <Icon icon={endIcon} size={20} mirrorInRtl />}
    </AriaLink>
  );
}
