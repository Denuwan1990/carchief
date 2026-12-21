import type { LucideIcon } from 'lucide-react';

import { cx } from '@/ui/internal/cx';
import styles from './Icon.module.css';

export type IconSize = 16 | 20 | 24 | 32;

export interface IconProps {
  /** A Lucide outline icon component, for example `Heart` from `lucide-react`. */
  readonly icon: LucideIcon;
  /** Pixel size from the icon scale. Defaults to 20. */
  readonly size?: IconSize | undefined;
  /**
   * Accessible name. Leave empty for decorative icons (the default); an icon is
   * never the only label of a control, so most icons stay decorative.
   */
  readonly label?: string | undefined;
  /** Mirror the glyph in right-to-left text, for arrows and chevrons that show direction. */
  readonly mirrorInRtl?: boolean | undefined;
  readonly className?: string | undefined;
}

/** Outline icon from the approved Lucide family, decorative unless labelled. */
export function Icon({ icon: Glyph, size = 20, label, mirrorInRtl = false, className }: IconProps) {
  const labelled = label !== undefined && label !== '';
  return (
    <Glyph
      className={cx(styles.icon, className)}
      width={size}
      height={size}
      strokeWidth={2}
      focusable="false"
      data-mirror={mirrorInRtl ? 'true' : undefined}
      {...(labelled
        ? { role: 'img', 'aria-label': label, 'aria-hidden': undefined }
        : { 'aria-hidden': true })}
    />
  );
}
