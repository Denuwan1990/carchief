import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import styles from './Surface.module.css';

export type SurfaceTone = 'light' | 'dark';

type SurfaceElement = 'div' | 'section' | 'aside' | 'footer';

export interface SurfaceProps extends Omit<ComponentPropsWithoutRef<'div'>, 'className' | 'style'> {
  /** `dark` switches descendants to their on-dark tokens (text, actions, focus ring). */
  readonly tone?: SurfaceTone | undefined;
  readonly as?: SurfaceElement | undefined;
  readonly className?: string | undefined;
  readonly children: ReactNode;
}

/**
 * Theme surface. Components read the surface through the `data-surface`
 * attribute, so the same Button or VehicleCard adapts on a navy band without
 * a separate variant.
 */
export function Surface({ tone = 'light', as: Element = 'div', className, children, ...rest }: SurfaceProps) {
  return (
    <Element {...rest} data-surface={tone} className={cx(styles.surface, className)}>
      {children}
    </Element>
  );
}
