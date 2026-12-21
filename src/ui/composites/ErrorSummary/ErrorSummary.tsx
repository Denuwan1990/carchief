import { CircleExclamationPoint } from 'lucide-react';
import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '@/ui/primitives/Icon';
import styles from './ErrorSummary.module.css';

export interface ErrorSummaryItem {
  /** The `id` of the field the message belongs to; the link moves focus there. */
  readonly fieldId: string;
  /** The same message shown next to the field, for example "Enter your full name". */
  readonly message: string;
}

export type ErrorSummaryHeadingLevel = 2 | 3 | 4;

export interface ErrorSummaryProps {
  /** Heading, for example "There is a problem". */
  readonly title: ReactNode;
  readonly errors: readonly ErrorSummaryItem[];
  /**
   * Move focus to the summary when it appears with errors (after a failed
   * submit). Defaults to true. Turn it off only when focus is managed elsewhere.
   */
  readonly focusOnMount?: boolean | undefined;
  /** Heading level of the title. Defaults to 2. */
  readonly headingLevel?: ErrorSummaryHeadingLevel | undefined;
  readonly className?: string | undefined;
}

/**
 * Form error summary (GOV.UK pattern). Lists every error as a link to its
 * field; activating a link moves focus to the field. Renders nothing when
 * there are no errors.
 */
export function ErrorSummary({
  title,
  errors,
  focusOnMount = true,
  headingLevel = 2,
  className,
}: ErrorSummaryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hasErrors = errors.length > 0;

  // Focus moves only when the summary appears, never on later re-renders, so it cannot steal focus while the visitor fixes fields.
  useEffect(() => {
    if (hasErrors && focusOnMount) containerRef.current?.focus();
  }, [hasErrors, focusOnMount]);

  if (!hasErrors) return null;

  const Heading = `h${headingLevel}` as const;

  const focusField = (event: MouseEvent<HTMLAnchorElement>, fieldId: string) => {
    const field = document.getElementById(fieldId);
    if (field === null) return;
    event.preventDefault();
    field.focus();
  };

  return (
    <div ref={containerRef} tabIndex={-1} className={cx(styles.errorSummary, className)}>
      <div role="alert" className={styles.inner}>
        <Heading className={styles.title}>
          <Icon icon={CircleExclamationPoint} size={20} className={styles.icon} />
          <span>{title}</span>
        </Heading>
        <ul className={styles.list}>
          {errors.map((error) => (
            <li key={error.fieldId}>
              <a
                href={`#${error.fieldId}`}
                className={styles.link}
                onClick={(event) => {
                  focusField(event, error.fieldId);
                }}
              >
                {error.message}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
