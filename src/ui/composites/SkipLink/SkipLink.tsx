import type { MouseEvent, ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import styles from './SkipLink.module.css';

export interface SkipLinkProps {
  /** The `id` of the main content landmark, for example "main-content". */
  readonly targetId: string;
  /** Visible label, for example "Skip to main content". */
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

/**
 * First focusable element of the page. Hidden until it receives keyboard
 * focus, then shown at the top inline-start corner; activating it moves focus
 * to the target (WCAG 2.4.1 Bypass Blocks).
 */
export function SkipLink({ targetId, children, className }: SkipLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(targetId);
    if (target === null) return;
    event.preventDefault();
    // A landmark such as <main> is not focusable by default; -1 makes it a programmatic focus target only.
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
  };

  return (
    <a href={`#${targetId}`} className={cx(styles.skipLink, className)} onClick={handleClick}>
      {children}
    </a>
  );
}
