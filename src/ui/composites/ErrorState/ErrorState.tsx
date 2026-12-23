import { Fragment, type ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { useAnswerCount } from '@/ui/internal/useAnswerCount';
import { Button } from '@/ui/primitives/Button';
import { Alert, type AlertHeadingLevel } from '../Alert';
import styles from './ErrorState.module.css';

export interface ErrorStateProps {
  /** What failed, for example "We could not load vehicles". */
  readonly title: ReactNode;
  /** What the visitor can do, for example "Check your connection and try again." */
  readonly description?: ReactNode;
  /** Visible label of the retry button, for example "Try again". */
  readonly retryLabel: string;
  /** Status added to the retry button's name while a retry runs, for example "Loading". */
  readonly retryingLabel: string;
  readonly onRetry: () => void;
  /** True while the retry request runs: the button shows a spinner and blocks repeat presses. */
  readonly isRetrying?: boolean | undefined;
  /** Heading level of the title. Defaults to 2. */
  readonly headingLevel?: AlertHeadingLevel | undefined;
  readonly className?: string | undefined;
}

/**
 * A load failure with a retry action, distinct from an empty result. It is an
 * alert from its first render, so screen readers announce it, but it never
 * moves focus.
 */
export function ErrorState({
  title,
  description,
  retryLabel,
  retryingLabel,
  onRetry,
  isRetrying = false,
  headingLevel = 2,
  className,
}: ErrorStateProps) {
  const answers = useAnswerCount(isRetrying);
  return (
    <Alert
      tone="error"
      isUrgent
      title={<Fragment key={answers}>{title}</Fragment>}
      headingLevel={headingLevel}
      className={cx(styles.errorState, className)}
      action={
        <Button
          variant="secondary"
          size="sm"
          isPending={isRetrying}
          pendingLabel={retryingLabel}
          onPress={() => {
            if (!isRetrying) onRetry();
          }}
        >
          {retryLabel}
        </Button>
      }
    >
      {description}
    </Alert>
  );
}
