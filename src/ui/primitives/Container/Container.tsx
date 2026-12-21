import type { ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import styles from './Container.module.css';

export type ContainerElement = 'div' | 'section' | 'header' | 'footer' | 'main';

export interface ContainerProps {
  readonly children: ReactNode;
  /** Element to render. Use `section` with `aria-labelledby` when the content forms a named region. */
  readonly as?: ContainerElement | undefined;
  readonly id?: string | undefined;
  readonly 'aria-label'?: string | undefined;
  readonly 'aria-labelledby'?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * Page-width wrapper: centres content up to the layout maximum (1216 px) with
 * the responsive page margin on both inline sides.
 */
export function Container({
  children,
  as: Element = 'div',
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  className,
}: ContainerProps) {
  return (
    <Element
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cx(styles.container, className)}
    >
      {children}
    </Element>
  );
}
