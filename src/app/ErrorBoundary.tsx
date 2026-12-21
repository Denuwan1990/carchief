import { Component, type ErrorInfo, type ReactNode } from 'react';
import { defineMessages, useIntl } from 'react-intl';

import styles from './FoundationPage.module.css';

const messages = defineMessages({
  heading: { id: 'error.heading', defaultMessage: 'Something went wrong' },
  body: { id: 'error.body', defaultMessage: 'The page could not be shown. Reload the page to try again.' },
  reload: { id: 'error.reload', defaultMessage: 'Reload page' },
});

function ErrorFallback() {
  const intl = useIntl();
  return (
    <article className={styles.page}>
      <h1 className={styles.title}>{intl.formatMessage(messages.heading)}</h1>
      <p className={styles.intro}>{intl.formatMessage(messages.body)}</p>
      <p>
        <button
          type="button"
          onClick={() => {
            window.location.reload();
          }}
        >
          {intl.formatMessage(messages.reload)}
        </button>
      </p>
    </article>
  );
}

interface ErrorBoundaryProps {
  readonly children: ReactNode;
}

interface ErrorBoundaryState {
  readonly failed: boolean;
}

/**
 * Last line of defence for rendering errors: shows a translated recovery
 * message instead of a blank page. Errors are still reported by React.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Rendering failed', error, info.componentStack);
  }

  override render(): ReactNode {
    return this.state.failed ? <ErrorFallback /> : this.props.children;
  }
}
