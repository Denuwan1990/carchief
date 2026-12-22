import type { ChangeEvent, ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { FieldDescription, FieldError, FieldLabel, joinIds, useFieldIds } from '../Field';
import styles from './TextField.module.css';

export type TextFieldType = 'text' | 'email' | 'tel' | 'search' | 'number' | 'url';
export type TextFieldInputMode = 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search';
export type TextFieldDirection = 'ltr' | 'rtl' | 'auto';

export interface TextFieldProps {
  /** Visible label and accessible name. Required: placeholders are never a label. */
  readonly label: ReactNode;
  /** Hint below the label, for example the expected format. Linked through `aria-describedby`. */
  readonly description?: ReactNode | undefined;
  /** Visible error. When set, the control gets `aria-invalid` and the error joins its description. */
  readonly errorMessage?: ReactNode | undefined;
  /** Controlled value. Pair it with `onChange`. */
  readonly value?: string | undefined;
  /** Initial value when uncontrolled. */
  readonly defaultValue?: string | undefined;
  /** Called with the new text on every change. */
  readonly onChange?: ((value: string) => void) | undefined;
  readonly onBlur?: (() => void) | undefined;
  /** Native input type. Ignored when `multiline`. */
  readonly type?: TextFieldType | undefined;
  /** Native autocomplete token, for example `email`, `tel` or `name` (WCAG 1.3.5). */
  readonly autoComplete?: string | undefined;
  /** Virtual keyboard hint, for example `numeric` for a year. */
  readonly inputMode?: TextFieldInputMode | undefined;
  readonly name?: string | undefined;
  /** Example value only. It is never a substitute for the label or description. */
  readonly placeholder?: string | undefined;
  readonly isRequired?: boolean | undefined;
  /** Visually hidden text added to the label when required, for example "required". */
  readonly requiredLabel?: string | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly isReadOnly?: boolean | undefined;
  /** Text direction override. Use `ltr` for email, phone, URL and model code fields in right-to-left pages. */
  readonly dir?: TextFieldDirection | undefined;
  readonly maxLength?: number | undefined;
  /** Renders a native `<textarea>` instead of an `<input>`. */
  readonly multiline?: boolean | undefined;
  /** Visible rows for `multiline`. Defaults to 4. */
  readonly rows?: number | undefined;
  /** Id of the native control, for example to link an error summary to the field. Generated when omitted. */
  readonly id?: string | undefined;
  /** Class for the field wrapper. */
  readonly className?: string | undefined;
}

/**
 * Single-line or multi-line text field: a native `<input>` or `<textarea>`
 * with a visible label, optional description and visible error.
 */
export function TextField({
  label,
  description,
  errorMessage,
  value,
  defaultValue,
  onChange,
  onBlur,
  type = 'text',
  autoComplete,
  inputMode,
  name,
  placeholder,
  isRequired = false,
  requiredLabel,
  isDisabled = false,
  isReadOnly = false,
  dir,
  maxLength,
  multiline = false,
  rows = 4,
  id,
  className,
}: TextFieldProps) {
  const ids = useFieldIds(id);
  const hasDescription = description !== undefined && description !== null && description !== '';
  const isInvalid = errorMessage !== undefined && errorMessage !== null && errorMessage !== '';

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange?.(event.target.value);
  };

  const shared = {
    id: ids.inputId,
    className: cx(styles.control),
    'data-field-part': 'control',
    name,
    placeholder,
    autoComplete,
    inputMode,
    dir,
    maxLength,
    required: isRequired,
    disabled: isDisabled,
    readOnly: isReadOnly,
    'aria-invalid': isInvalid || undefined,
    'aria-describedby': joinIds(hasDescription && ids.descriptionId, isInvalid && ids.errorId),
    onChange: handleChange,
    onBlur:
      onBlur === undefined
        ? undefined
        : () => {
            onBlur();
          },
    ...(value === undefined ? { defaultValue } : { value }),
  };

  return (
    <div className={cx(styles.field, className)} data-field="" data-invalid={isInvalid || undefined}>
      <FieldLabel htmlFor={ids.inputId} isRequired={isRequired} requiredLabel={requiredLabel}>
        {label}
      </FieldLabel>
      {hasDescription && <FieldDescription id={ids.descriptionId}>{description}</FieldDescription>}
      {multiline ? <textarea {...shared} rows={rows} data-multiline="" /> : <input {...shared} type={type} />}
      {isInvalid && <FieldError id={ids.errorId}>{errorMessage}</FieldError>}
    </div>
  );
}
