import type { ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { FieldDescription, FieldError, FieldLegend, joinIds, useFieldIds } from '../Field';
import styles from './Checkbox.module.css';

export interface CheckboxGroupProps {
  /** Visible group name, rendered as the `<legend>`. */
  readonly label: ReactNode;
  /** `Checkbox` elements. */
  readonly children: ReactNode;
  /** Hint below the legend, linked to the group through `aria-describedby`. */
  readonly description?: ReactNode | undefined;
  /** Visible group error, linked to the group through `aria-describedby`. */
  readonly errorMessage?: ReactNode | undefined;
  /** `2` lays the options out in two columns from 768 px; phones always use one column. */
  readonly columns?: 1 | 2 | undefined;
  readonly isRequired?: boolean | undefined;
  /** Visually hidden text added to the legend when required, for example "required". */
  readonly requiredLabel?: string | undefined;
  readonly className?: string | undefined;
}

/** Related checkboxes in a native `<fieldset>` named by its `<legend>`. */
export function CheckboxGroup({
  label,
  children,
  description,
  errorMessage,
  columns = 1,
  isRequired = false,
  requiredLabel,
  className,
}: CheckboxGroupProps) {
  const ids = useFieldIds();
  const hasDescription = description !== undefined && description !== null && description !== '';
  const isInvalid = errorMessage !== undefined && errorMessage !== null && errorMessage !== '';

  return (
    <fieldset
      className={cx(styles.group, className)}
      data-columns={columns}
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
      <div className={styles.options}>{children}</div>
    </fieldset>
  );
}
