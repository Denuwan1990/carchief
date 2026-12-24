import { useEffect, useRef, useState, type ReactNode } from 'react';
import { defineMessages, useIntl } from 'react-intl';

import { useGuardedRequest } from '@/features/inventory';
import { DocumentTitle } from '@/sections';
import type { ReferenceData, ReferenceDataSource } from '@/services';
import { ErrorState, focusLandmark } from '@/ui';

import { decodeFragment } from './decodeFragment';
import { focusHashTarget } from './focusHashTarget';
import styles from './Page.module.css';

const messages = defineMessages({
  heading: { id: 'start.heading', defaultMessage: 'CarChief' },
  loading: { id: 'start.loading', defaultMessage: 'Loading the vehicle search' },
  failedTitle: { id: 'start.failedTitle', defaultMessage: 'We could not load the vehicle search' },
  failedBody: { id: 'start.failedBody', defaultMessage: 'Check your connection and try again.' },
  retry: { id: 'start.retry', defaultMessage: 'Try again' },
  retrying: { id: 'start.retrying', defaultMessage: 'Loading' },
});

/** Most answers arrive sooner, and a text that only flashes helps nobody. */
const quietMs = 400;

/** The status is on the page before its text, so screen readers announce the text. */
function LoadingStatus() {
  const intl = useIntl();
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSlow(true);
    }, quietMs);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  return (
    <p role="status" className={styles.intro}>
      {isSlow && intl.formatMessage(messages.loading)}
    </p>
  );
}

export interface ReferenceDataGateProps {
  /** Data that is part of the build. The site then shows at once, and nothing is loaded. */
  readonly initial: ReferenceData | null;
  readonly source: ReferenceDataSource;
  readonly children: (data: ReferenceData) => ReactNode;
}

/**
 * Shows the site as soon as its reference data is there. Without it no page
 * can work, so a failure takes the whole page, with a way to try again.
 */
export function ReferenceDataGate({ initial, source, children }: ReferenceDataGateProps) {
  const intl = useIntl();
  const request = useGuardedRequest(initial === null ? 'reference-data' : null, (signal) =>
    source.load(signal),
  );
  const data = initial ?? request.data;
  const isReady = data !== undefined;
  const hasRetried = useRef(false);

  const hasWaited = initial === null;

  // By now the browser has stopped looking for the section that the address names.
  useEffect(() => {
    const target = hasWaited && isReady ? decodeFragment(window.location.hash) : null;
    if (target !== null) focusHashTarget(target);
  }, [hasWaited, isReady]);

  // The pressed button is gone with the message, so the focus goes to the start of the page that replaces it.
  useEffect(() => {
    if (!isReady || !hasRetried.current) return;
    hasRetried.current = false;
    if (document.activeElement !== document.body) return;
    const start = document.querySelector<HTMLElement>('main h1') ?? document.querySelector('main');
    if (start !== null) focusLandmark(start, { preventScroll: true });
  }, [isReady]);

  if (data !== undefined) return children(data);
  const hasFailed = request.status === 'error' || request.isRetrying;
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{intl.formatMessage(messages.heading)}</h1>
      {hasFailed ? (
        <>
          <DocumentTitle page={intl.formatMessage(messages.failedTitle)} />
          <ErrorState
            title={intl.formatMessage(messages.failedTitle)}
            description={intl.formatMessage(messages.failedBody)}
            retryLabel={intl.formatMessage(messages.retry)}
            retryingLabel={intl.formatMessage(messages.retrying)}
            isRetrying={request.isRetrying}
            onRetry={() => {
              hasRetried.current = true;
              request.retry();
            }}
          />
        </>
      ) : (
        <LoadingStatus />
      )}
    </main>
  );
}
