import { ChevronDown } from 'lucide-react';
import type { ChangeEvent, ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { FieldDescription, FieldError, FieldLabel, joinIds, useFieldIds } from '../Field';
import { Icon } from '../Icon';
import styles from './Select.module.css';

export interface SelectOption {
  readonly value: string;
  /** Visible option text (already translated). */
  readonly label: string;
  /** Language of the option text, for example `fr` for "Français" in a language picker. */
  readonly lang?: string | undefined;
  readonly isDisabled?: boolean | undefined;
}

export type SelectLabelPlacement = 'stacked' | 'inline';

export interface SelectProps {
  /** Visible label and accessible name. */
  readonly label: ReactNode;
  readonly options: readonly SelectOption[];
  /**
   * `stacked` (default) puts the label above the control. `inline` draws it
   * inside the control box (compact search panels); it stays the programmatic label.
   */
  readonly labelPlacement?: SelectLabelPlacement | undefined;
  /**
   * Text of a first option with an empty value, for example "Any make" or "Select a port".
   * It is selected when there is no value. With `isRequired`, choosing it fails native validation.
   */
  readonly placeholder?: string | undefined;
  /** Controlled value. Pair it with `onChange`. */
  readonly value?: string | undefined;
  /** Initial value when uncontrolled. Defaults to the placeholder option when there is one. */
  readonly defaultValue?: string | undefined;
  /** Called with the selected option value. */
  readonly onChange?: ((value: string) => void) | undefined;
  readonly onBlur?: (() => void) | undefined;
  /** Hint linked through `aria-describedby`. */
  readonly description?: ReactNode | undefined;
  /** Visible error. When set, the control gets `aria-invalid` and the error joins its description. */
  readonly errorMessage?: ReactNode | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly isRequired?: boolean | undefined;
  /** Visually hidden text added to the label when required, for example "required". */
  readonly requiredLabel?: string | undefined;
  readonly name?: string | undefined;
  /** Native autocomplete token, for example `country`. */
  readonly autoComplete?: string | undefined;
  /** Id of the native control. Generated when omitted. */
  readonly id?: string | undefined;
  /** Class for the field wrapper. */
  readonly className?: string | undefined;
}

/**
 * Single choice from a short list: a native `<select>`, so the platform picker,
 * keyboard behaviour and screen reader support come for free on every device.
 */
export function Select({
  label,
  options,
  labelPlacement = 'stacked',
  placeholder,
  value,
  defaultValue,
  onChange,
  onBlur,
  description,
  errorMessage,
  isDisabled = false,
  isRequired = false,
  requiredLabel,
  name,
  autoComplete,
  id,
  className,
}: SelectProps) {
  const ids = useFieldIds(id);
  const hasDescription = description !== undefined && description !== null && description !== '';
  const isInvalid = errorMessage !== undefined && errorMessage !== null && errorMessage !== '';
  const hasPlaceholder = placeholder !== undefined;
  const initialValue = defaultValue ?? (hasPlaceholder ? '' : undefined);

  const labelElement = (
    <FieldLabel
      htmlFor={ids.inputId}
      isRequired={isRequired}
      requiredLabel={requiredLabel}
      className={cx(labelPlacement === 'inline' && styles.inlineLabel)}
    >
      {label}
    </FieldLabel>
  );

  return (
    <div
      className={cx(styles.field, className)}
      data-field=""
      data-label-placement={labelPlacement}
      data-invalid={isInvalid || undefined}
      data-disabled={isDisabled || undefined}
    >
      {labelPlacement === 'stacked' && labelElement}
      {hasDescription && <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>}
      <div className={styles.control} data-field-part="control">
        {labelPlacement === 'inline' && labelElement}
        <select
          id={ids.inputId}
          className={styles.select}
          name={name}
          autoComplete={autoComplete}
          required={isRequired}
          disabled={isDisabled}
          aria-invalid={isInvalid || undefined}
          aria-describedby={joinIds(hasDescription && ids.descriptionId, isInvalid && ids.errorId)}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
            onChange?.(event.target.value);
          }}
          onBlur={
            onBlur === undefined
              ? undefined
              : () => {
                  onBlur();
                }
          }
          {...(value === undefined ? { defaultValue: initialValue } : { value })}
        >
          {hasPlaceholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value} lang={option.lang} disabled={option.isDisabled}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon icon={ChevronDown} size={20} className={styles.chevron} />
      </div>
      {isInvalid && <FieldError id={ids.errorId}>{errorMessage}</FieldError>}
    </div>
  );
}
