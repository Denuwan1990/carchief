import type { ChangeEvent, ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { FieldDescription, FieldError, FieldLegend, joinIds, useFieldIds } from '../Field';
import styles from './RadioGroup.module.css';

export interface RadioOption {
  readonly value: string;
  readonly label: ReactNode;
  readonly isDisabled?: boolean | undefined;
}

export interface RadioGroupProps {
  /** Visible group name, rendered as the `<legend>`. */
  readonly label: ReactNode;
  /** Shared `name` of the native radios. */
  readonly name: string;
  readonly options: readonly RadioOption[];
  /** Controlled selected value. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Hint below the legend, linked to the group through `aria-describedby`. */
  readonly description?: ReactNode | undefined;
  /** Visible group error, linked to the group through `aria-describedby`. */
  readonly errorMessage?: ReactNode | undefined;
  /** `row` places short options side by side when they fit; phones wrap them. */
  readonly orientation?: 'column' | 'row' | undefined;
  /**
   * Marks the legend and sets `required` on every native radio. Use it in a form
   * with `noValidate` that shows its own errors; otherwise the browser shows its message too.
   */
  readonly isRequired?: boolean | undefined;
  /** Visually hidden text added to the legend when required, for example "required". */
  readonly requiredLabel?: string | undefined;
  /** Id of the first radio, so an error summary link can move focus into the group. */
  readonly id?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * One choice from a few visible options: native radios in a `<fieldset>`, so
 * arrow keys, forms and screen readers behave natively. The circle mirrors the
 * hidden input's state, and label text and circle form one 44 px target.
 */
export function RadioGroup({
  label,
  name,
  options,
  value,
  onChange,
  description,
  errorMessage,
  orientation = 'column',
  isRequired = false,
  requiredLabel,
  id,
  className,
}: RadioGroupProps) {
  const ids = useFieldIds();
  const hasDescription = description !== undefined && description !== null && description !== '';
  const isInvalid = errorMessage !== undefined && errorMessage !== null && errorMessage !== '';

  return (
    <fieldset
      className={cx(styles.group, className)}
      data-orientation={orientation}
      data-invalid={isInvalid || undefined}
      aria-describedby={joinIds(hasDescription && ids.descriptionId, isInvalid && ids.errorId)}
    >
      <FieldLegend isRequired={isRequired} requiredLabel={requiredLabel}>
        {label}
      </FieldLegend>
      {hasDescription && (
        <FieldDescription id={ids.descriptionId} className={styles.groupText}>
          {description}
        </FieldDescription>
      )}
      {isInvalid && (
        <FieldError id={ids.errorId} className={styles.groupText}>
          {errorMessage}
        </FieldError>
      )}
      <div className={styles.options}>
        {options.map((option, index) => {
          const inputId = index === 0 && id !== undefined ? id : `${ids.inputId}-${String(index)}`;
          return (
            <label key={option.value} className={styles.target} htmlFor={inputId}>
              <input
                id={inputId}
                type="radio"
                className={styles.input}
                name={name}
                value={option.value}
                checked={option.value === value}
                required={isRequired}
                disabled={option.isDisabled}
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  if (event.target.checked) onChange(option.value);
                }}
              />
              <span className={styles.circle} aria-hidden="true" />
              <span className={styles.labelText}>{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
