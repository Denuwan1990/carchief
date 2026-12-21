import type { CSSProperties } from 'react';

import { cx } from '@/ui/internal/cx';
import styles from './Skeleton.module.css';

export type SkeletonShape = 'block' | 'text' | 'circle';

export interface SkeletonProps {
  /** `block` for images and cards, `text` for a line of text, `circle` for avatars and icons. */
  readonly shape?: SkeletonShape | undefined;
  /** CSS length, for example `60%` or `12rem`. Defaults: 100% (block, text), 48 px (circle). */
  readonly inlineSize?: string | undefined;
  /** CSS length, for example `1rem`. Defaults: 1 em for text; blocks use `ratio` instead. Ignored for circles. */
  readonly blockSize?: string | undefined;
  /** Aspect ratio for blocks, for example `4 / 3` for a vehicle photo. Defaults to `16 / 9`. */
  readonly ratio?: string | undefined;
  readonly className?: string | undefined;
}

type SkeletonStyle = CSSProperties & Record<`--skeleton-${string}`, string>;

/**
 * Decorative loading placeholder. It is hidden from assistive technology:
 * the parent region announces the loading state (for example with
 * `aria-busy` and a polite status message).
 */
export function Skeleton({ shape = 'block', inlineSize, blockSize, ratio, className }: SkeletonProps) {
  const style: SkeletonStyle = {};
  if (inlineSize !== undefined) style['--skeleton-inline-size'] = inlineSize;
  if (blockSize !== undefined) style['--skeleton-block-size'] = blockSize;
  if (ratio !== undefined) style['--skeleton-ratio'] = ratio;
  const hasStyle = Object.keys(style).length > 0;

  return (
    <span
      aria-hidden="true"
      className={cx(styles.skeleton, className)}
      data-shape={shape}
      {...(hasStyle ? { style } : {})}
    />
  );
}
