import { Component, useEffect, useRef, type ErrorInfo, type ReactNode } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { Link } from 'react-router';

import { DocumentTitle } from '@/sections';
import { Button, focusLandmark } from '@/ui';

import styles from './Page.module.css';

const messages = defineMessages({
  heading: { id: 'error.heading', defaultMessage: 'Something went wrong' },
  body: { id: 'error.body', defaultMessage: 'The page could not be shown. Reload the page to try again.' },
  reload: { id: 'error.reload', defaultMessage: 'Reload page' },
  home: { id: 'notFound.home', defaultMessage: 'Go to the home page' },
});

function ReloadButton() {
  const intl = useIntl();
  return (
    <Button
      variant="secondary"
      onPress={() => {
        window.location.reload();
      }}
    >
      {intl.formatMessage(messages.reload)}
    </Button>
  );
}

/** Replaces everything, so it uses nothing that needs a router or another provider than the language. */
function ApplicationFault() {
  const intl = useIntl();
  return (
    <article className={styles.page}>
      <h1 className={styles.title}>{intl.formatMessage(messages.heading)}</h1>
      <p className={styles.intro}>{intl.formatMessage(messages.body)}</p>
      <p>
        <ReloadButton />
      </p>
    </article>
  );
}

/**
 * Replaces one page inside the page frame. Focus goes to the heading, so it is
 * not lost with the control that failed; after a link, the frame then moves it
 * to main as for every page. No alert role: focus and an alert would be read twice.
 */
function PageFault() {
  const intl = useIntl();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (headingRef.current) focusLandmark(headingRef.current);
  }, []);
  const heading = intl.formatMessage(messages.heading);
  return (
    <article className={styles.page}>
      <DocumentTitle page={heading} />
      <h1 ref={headingRef} className={styles.title}>
        {heading}
      </h1>
      <p className={styles.intro}>{intl.formatMessage(messages.body)}</p>
      <p>
        <ReloadButton />
      </p>
      <p>
        <Link to="/">{intl.formatMessage(messages.home)}</Link>
      </p>
    </article>
  );
}

interface ErrorBoundaryProps {
  readonly children: ReactNode;
  /** `application` replaces everything; `page` replaces one page and keeps the frame around it. */
  readonly variant?: 'application' | 'page' | undefined;
  /** A new value tries the children again, for example the key of the next address. */
  readonly resetKey?: string | undefined;
  /** Called when the children are shown again after a fault. */
  readonly onRecover?: (() => void) | undefined;
}

interface ErrorBoundaryState {
  readonly failed: boolean;
}

/**
 * Contains rendering errors: shows a translated recovery message instead of a
 * blank page. Errors are still reported by React.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Rendering failed', error, info.componentStack);
  }

  override componentDidUpdate(previous: ErrorBoundaryProps, previousState: ErrorBoundaryState): void {
    // Only a fault that was already on screen: a page that fails on arrival must not be tried twice.
    if (previousState.failed && this.state.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
    if (previousState.failed && !this.state.failed) this.props.onRecover?.();
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.variant === 'page' ? <PageFault /> : <ApplicationFault />;
  }
}
