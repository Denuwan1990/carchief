import { CircleAlert } from 'lucide-react';
import { useId, useMemo, type ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '../Icon';
import { VisuallyHidden } from '../VisuallyHidden';
import styles from './Field.module.css';

export interface FieldIds {
  /** Id for the native control; its label points here through `htmlFor`. */
  readonly inputId: string;
  /** Id for the description (hint) text. */
  readonly descriptionId: string;
  /** Id for the error text. */
  readonly errorId: string;
}

/**
 * Stable ids for one field (control, description and error), built on React
 * `useId`. Pass `preferredInputId` when the caller needs a known control id,
 * for example to link an error summary to the field.
 */
export function useFieldIds(preferredInputId?: string): FieldIds {
  const base = useId();
  return useMemo(
    () => ({
      inputId: preferredInputId ?? `${base}-control`,
      descriptionId: `${base}-description`,
      errorId: `${base}-error`,
    }),
    [base, preferredInputId],
  );
}

/** Joins the ids that are present into an `aria-describedby` value; undefined when none are. */
export function joinIds(...ids: readonly (string | false | null | undefined)[]): string | undefined {
  const joined = ids.filter(Boolean).join(' ');
  return joined === '' ? undefined : joined;
}

export interface RequiredMarkProps {
  readonly isRequired: boolean;
  readonly requiredLabel?: string | undefined;
}

/** Decorative asterisk (drawn in CSS) plus optional hidden text, so the name can say "required". */
export function RequiredMark({ isRequired, requiredLabel }: RequiredMarkProps) {
  if (!isRequired) return null;
  return (
    <>
      <span className={styles.requiredMark} aria-hidden="true" data-required-mark="" />
      {requiredLabel !== undefined && requiredLabel !== '' && (
        <>
          {/* The space keeps the computed name readable ("Full name required"). */}{' '}
          <VisuallyHidden>{requiredLabel}</VisuallyHidden>
        </>
      )}
    </>
  );
}

export interface FieldLabelProps {
  /** Id of the native control this label names. */
  readonly htmlFor: string;
  readonly children: ReactNode;
  /** Shows a decorative required mark. The control itself carries the native `required` state. */
  readonly isRequired?: boolean | undefined;
  /**
   * Visually hidden text added to the name when required, for example "required".
   * Optional: the native `required` attribute is already announced by most screen readers.
   */
  readonly requiredLabel?: string | undefined;
  readonly className?: string | undefined;
}

/** Visible label for a single form control, linked through `htmlFor`. */
export function FieldLabel({
  htmlFor,
  children,
  isRequired = false,
  requiredLabel,
  className,
}: FieldLabelProps) {
  return (
    <label htmlFor={htmlFor} className={cx(styles.label, className)} data-field-part="label">
      {children}
      <RequiredMark isRequired={isRequired} requiredLabel={requiredLabel} />
    </label>
  );
}

export interface FieldLegendProps {
  readonly children: ReactNode;
  /** Shows a decorative required mark for the group. */
  readonly isRequired?: boolean | undefined;
  /** Visually hidden text added to the group name when required, for example "required". */
  readonly requiredLabel?: string | undefined;
  readonly className?: string | undefined;
}

/** Visible name of a `<fieldset>` group, styled like a field label. Must be the fieldset's first child. */
export function FieldLegend({ children, isRequired = false, requiredLabel, className }: FieldLegendProps) {
  return (
    <legend className={cx(styles.label, styles.legend, className)}>
      {children}
      <RequiredMark isRequired={isRequired} requiredLabel={requiredLabel} />
    </legend>
  );
}

export interface FieldDescriptionProps {
  /** Referenced from the control's `aria-describedby`. */
  readonly id: string;
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

/** Hint text below a label, for example the expected format. Linked through `aria-describedby`. */
export function FieldDescription({ id, children, className }: FieldDescriptionProps) {
  return (
    <p id={id} className={cx(styles.description, className)} data-field-part="description">
      {children}
    </p>
  );
}

export interface FieldErrorProps {
  /** Referenced from the control's `aria-describedby`. */
  readonly id: string;
  /** Says what went wrong and how to fix it, for example "Select a destination port." */
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

/**
 * Visible error text with a decorative alert icon, so the error never relies on
 * colour alone. Linked through `aria-describedby`; the control sets `aria-invalid`.
 * It is not a live region: the form announces errors (for example with an error summary).
 */
export function FieldError({ id, children, className }: FieldErrorProps) {
  return (
    <p id={id} className={cx(styles.error, className)} data-field-part="error">
      <Icon icon={CircleAlert} size={16} className={styles.errorIcon} />
      <span>{children}</span>
    </p>
  );
}
