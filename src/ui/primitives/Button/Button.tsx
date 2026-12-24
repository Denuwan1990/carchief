import type { LucideIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Button as AriaButton, ProgressBar, ToggleButton } from 'react-aria-components';

import { cx } from '@/ui/internal/cx';
import { Icon } from '../Icon';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'text';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonBaseProps {
  /** Visible label. Keep it short and specific ("Search vehicles", not "Submit"). */
  readonly children: ReactNode;
  /** `primary` is the single red action of a view; it adapts to dark surfaces automatically. */
  readonly variant?: ButtonVariant | undefined;
  /** `sm` is 44 px tall on phones and 40 px from 768 px; `md` 48 px; `lg` 56 px. */
  readonly size?: ButtonSize | undefined;
  readonly type?: 'button' | 'submit' | 'reset' | undefined;
  readonly isDisabled?: boolean | undefined;
  /**
   * Unavailable but discoverable: the button stays focusable, is exposed with
   * `aria-disabled="true"`, ignores presses, submits nothing and uses the disabled
   * colours. Pair it with `describedBy` that explains why (for example a full
   * comparison). A form with a single text field still submits on Enter in that
   * field, because HTML does not need a submit button for it: the `onSubmit`
   * handler of the form has to check the same condition. The same is true of `isPending`.
   */
  readonly isUnavailable?: boolean | undefined;
  /** Icon before the label (inline start). Decorative. */
  readonly startIcon?: LucideIcon | undefined;
  /** Icon after the label (inline end). Decorative; directional icons mirror in RTL. */
  readonly endIcon?: LucideIcon | undefined;
  readonly fullWidth?: boolean | undefined;
  /**
   * Overrides the accessible name. It must start with the visible label
   * (WCAG 2.5.3), for example "Compare 2021 Toyota Sienta G, CCD-104501".
   */
  readonly accessibleName?: string | undefined;
  /** IDs of elements that describe the button, such as a limit message. */
  readonly describedBy?: string | undefined;
  /** Present for toggle buttons: exposes `aria-pressed`. */
  readonly isPressed?: boolean | undefined;
  readonly onPress?: (() => void) | undefined;
  readonly form?: string | undefined;
}

type PendingProps =
  | { readonly isPending?: false; readonly pendingLabel?: never }
  | {
      /** Blocks presses, keeps focus and shows a spinner (for example while a request is sent). */
      readonly isPending: boolean;
      /** Short status added to the name while pending, for example "Sending". */
      readonly pendingLabel: string;
    };

export type ButtonProps = ButtonBaseProps & PendingProps;

/** The CarChief action button: a native `<button>` with variants, sizes, icons, toggle and pending states. */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  isDisabled = false,
  isUnavailable = false,
  isPending = false,
  pendingLabel,
  startIcon,
  endIcon,
  fullWidth = false,
  accessibleName,
  describedBy,
  isPressed,
  onPress,
  form,
}: ButtonProps) {
  const labelId = useId();
  const progressId = useId();
  const content = (
    <>
      {isPending ? (
        <ProgressBar
          id={progressId}
          isIndeterminate
          aria-label={pendingLabel ?? ''}
          className={cx(styles.spinner)}
        >
          <span className={styles.spinnerRing} aria-hidden="true" />
        </ProgressBar>
      ) : (
        startIcon && <Icon icon={startIcon} size={20} />
      )}
      <span id={labelId} className={styles.label}>
        {children}
      </span>
      {endIcon && <Icon icon={endIcon} size={20} mirrorInRtl />}
    </>
  );

  const shared = {
    className: cx(styles.button),
    isDisabled,
    'data-variant': variant,
    'data-size': size,
    'data-full-width': fullWidth || undefined,
    // While pending, the name also carries the pending label.
    ...(accessibleName === undefined
      ? { 'aria-labelledby': isPending ? `${labelId} ${progressId}` : labelId }
      : { 'aria-label': isPending ? `${accessibleName} ${pendingLabel ?? ''}` : accessibleName }),
    ...(describedBy === undefined ? {} : { 'aria-describedby': describedBy }),
    ...(isUnavailable ? { 'aria-disabled': true, 'data-unavailable': true } : {}),
  };
  const press = () => {
    if (!isUnavailable && !isPending) onPress?.();
  };

  if (isPressed !== undefined) {
    return (
      <ToggleButton {...shared} isSelected={isPressed} onChange={press}>
        {content}
      </ToggleButton>
    );
  }

  /*
   * The pending state is built here rather than with React Aria's `isPending`,
   * whose announcement points at the button by id and stays in the page as an
   * unnamed image when the form is replaced by its confirmation.
   */
  return (
    <>
      <AriaButton
        {...shared}
        type={isPending || isUnavailable ? 'button' : type}
        {...(isPending ? { 'aria-disabled': true, 'data-pending': true } : {})}
        {...(form === undefined ? {} : { form })}
        {...(onPress === undefined ? {} : { onPress: press })}
      >
        {content}
      </AriaButton>
      {pendingLabel !== undefined && (
        <span role="status" className="cc-visually-hidden">
          {isPending ? pendingLabel : ''}
        </span>
      )}
    </>
  );
}
