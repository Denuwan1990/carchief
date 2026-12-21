import { Check, Minus } from 'lucide-react';
import { useEffect, useRef, type ChangeEvent, type ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { FieldDescription, joinIds, useFieldIds } from '../Field';
import { Icon } from '../Icon';
import styles from './Checkbox.module.css';

export interface CheckboxProps {
  /** Visible label. The label text and the box form one click and touch target. */
  readonly children: ReactNode;
  /** Hint below the label, linked through `aria-describedby`. */
  readonly description?: ReactNode | undefined;
  /** Controlled checked state. Pair it with `onChange`. */
  readonly isSelected?: boolean | undefined;
  /** Initial checked state when uncontrolled. */
  readonly defaultSelected?: boolean | undefined;
  /** Called with the new checked state. */
  readonly onChange?: ((isSelected: boolean) => void) | undefined;
  readonly isDisabled?: boolean | undefined;
  /** Mixed state, for example "All body types" when only some are chosen. Announced as "mixed". */
  readonly isIndeterminate?: boolean | undefined;
  readonly isRequired?: boolean | undefined;
  /** Marks this checkbox invalid, for example a required consent that is not given. Pair it with visible error text. */
  readonly isInvalid?: boolean | undefined;
  readonly name?: string | undefined;
  /** Submitted value when checked. Defaults to the browser's "on". */
  readonly value?: string | undefined;
  /** Id of the native input. Generated when omitted. */
  readonly id?: string | undefined;
  /** Extra ids that describe the checkbox, for example a group-level error. */
  readonly describedBy?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * Native checkbox with a custom box. The real `<input type="checkbox">` stays
 * in place (visually hidden, still focusable), so keyboard, forms and screen
 * readers work natively; the box only mirrors its state.
 */
export function Checkbox({
  children,
  description,
  isSelected,
  defaultSelected,
  onChange,
  isDisabled = false,
  isIndeterminate = false,
  isRequired = false,
  isInvalid = false,
  name,
  value,
  id,
  describedBy,
  className,
}: CheckboxProps) {
  const ids = useFieldIds(id);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasDescription = description !== undefined && description !== null && description !== '';

  // `indeterminate` exists only as a DOM property, not as an HTML attribute.
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = isIndeterminate;
  }, [isIndeterminate]);

  return (
    <div
      className={cx(styles.checkbox, className)}
      data-disabled={isDisabled || undefined}
      data-invalid={isInvalid || undefined}
    >
      <label className={styles.target} htmlFor={ids.inputId}>
        <input
          ref={inputRef}
          id={ids.inputId}
          type="checkbox"
          className={styles.input}
          name={name}
          value={value}
          required={isRequired}
          disabled={isDisabled}
          aria-invalid={isInvalid || undefined}
          aria-describedby={joinIds(hasDescription && ids.descriptionId, describedBy)}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            onChange?.(event.target.checked);
          }}
          {...(isSelected === undefined ? { defaultChecked: defaultSelected } : { checked: isSelected })}
        />
        <span className={styles.box} aria-hidden="true">
          <Icon icon={Check} size={16} className={styles.checkIcon} />
          <Icon icon={Minus} size={16} className={styles.mixedIcon} />
        </span>
        <span className={styles.labelText}>{children}</span>
      </label>
      {hasDescription && (
        <FieldDescription id={ids.descriptionId} className={styles.description}>
          {description}
        </FieldDescription>
      )}
    </div>
  );
}
