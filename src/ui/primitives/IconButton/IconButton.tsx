import type { LucideIcon } from 'lucide-react';
import { Button as AriaButton, ToggleButton } from 'react-aria-components';

import { cx } from '@/ui/internal/cx';
import { Icon } from '../Icon';
import styles from './IconButton.module.css';

export type IconButtonVariant = 'solid' | 'ghost' | 'onPhoto';
export type IconButtonSize = 'sm' | 'md';

export interface IconButtonProps {
  readonly icon: LucideIcon;
  /**
   * Required accessible name. Keep it constant for toggles and expose state
   * through `isPressed`, for example "Save 2024 Suzuki Swift Hybrid, STK165047".
   */
  readonly label: string;
  /** `onPhoto` adds a solid backing so the control stays visible over photography. */
  readonly variant?: IconButtonVariant | undefined;
  /** `md` is 44 x 44 px (the touch target); `sm` is 40 x 40 px from 768 px and 44 px on phones. */
  readonly size?: IconButtonSize | undefined;
  /** Present for toggles (save, pin): exposes `aria-pressed`. */
  readonly isPressed?: boolean | undefined;
  /** Icon used while pressed, for example a filled heart. Defaults to `icon`. */
  readonly pressedIcon?: LucideIcon | undefined;
  readonly isDisabled?: boolean | undefined;
  /** Mirror a directional glyph (arrows, chevrons) in right-to-left text. */
  readonly mirrorInRtl?: boolean | undefined;
  readonly describedBy?: string | undefined;
  readonly onPress?: (() => void) | undefined;
}

/** Icon-only action with a required name and an optional pressed state. */
export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  isPressed,
  pressedIcon,
  isDisabled = false,
  mirrorInRtl = false,
  describedBy,
  onPress,
}: IconButtonProps) {
  const glyph = isPressed && pressedIcon ? pressedIcon : icon;
  const shared = {
    className: cx(styles.iconButton),
    'aria-label': label,
    isDisabled,
    'data-variant': variant,
    'data-size': size,
    ...(describedBy === undefined ? {} : { 'aria-describedby': describedBy }),
  };
  const content = <Icon icon={glyph} size={20} mirrorInRtl={mirrorInRtl} />;

  if (isPressed !== undefined) {
    return (
      <ToggleButton {...shared} isSelected={isPressed} onChange={() => onPress?.()}>
        {content}
      </ToggleButton>
    );
  }
  return (
    <AriaButton {...shared} {...(onPress === undefined ? {} : { onPress })}>
      {content}
    </AriaButton>
  );
}
