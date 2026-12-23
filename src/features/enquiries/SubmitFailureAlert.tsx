import { useEffect, useRef } from 'react';
import { useIntl } from 'react-intl';

import type { VehicleSummary } from '@/domain';
import type { RequestErrorCode } from '@/services';
import { Alert, Button, ButtonLink, useAnswerCount } from '@/ui';

import { similarCarHref, vehicleMessages } from '../vehicle-collection';
import styles from './Enquiry.module.css';
import { enquiryMessages as m } from './messages';

export interface SubmitFailureAlertProps {
  readonly code: RequestErrorCode;
  /** The vehicle in the request, or null when there is none. */
  readonly vehicle: VehicleSummary | null;
  /** True while the next attempt runs: the message and the button stay in place, and the send button shows the progress. */
  readonly isSending: boolean;
  readonly onRetry: () => void;
}

/**
 * Why a request did not go through, and the next step that can help. After a
 * lost answer (`unconfirmed`) it never says that nothing was sent, because the
 * request may have arrived. The form around it keeps every value.
 */
export function SubmitFailureAlert({ code, vehicle, isSending, onRetry }: SubmitFailureAlertProps) {
  const intl = useIntl();
  const ref = useRef<HTMLDivElement>(null);
  const answers = useAnswerCount(isSending);
  // Without a vehicle in the request, its availability cannot be the reason to show.
  const kind = code === 'vehicleNotAvailable' && vehicle === null ? 'unavailable' : code;

  // Try again can lead to an answer without that button. The focus it held moves to the new message.
  useEffect(() => {
    if (document.activeElement === document.body) ref.current?.focus();
  }, [kind]);

  const text = {
    unavailable: [m.failedTitle, m.failedBody],
    unconfirmed: [m.unconfirmedTitle, m.unconfirmedBody],
    rateLimited: [m.rateLimitedTitle, m.rateLimitedBody],
    vehicleNotAvailable: [m.vehicleGoneTitle, m.vehicleGoneBody],
    invalidRequest: [m.problemTitle, m.refusedBody],
  } as const;
  const [title, body] = text[kind];

  return (
    <div ref={ref} tabIndex={-1} className={styles.failure}>
      <Alert
        tone="error"
        isUrgent
        headingLevel={2}
        title={<span key={answers}>{intl.formatMessage(title)}</span>}
        action={
          kind === 'vehicleNotAvailable' && vehicle !== null ? (
            <div className={styles.actions}>
              <ButtonLink size="sm" href={similarCarHref(vehicle)}>
                {intl.formatMessage(vehicleMessages.findSimilar)}
              </ButtonLink>
              <ButtonLink size="sm" variant="outline" href="/quote">
                {intl.formatMessage(vehicleMessages.generalQuote)}
              </ButtonLink>
            </div>
          ) : kind === 'invalidRequest' ? undefined : (
            <Button variant="secondary" size="sm" onPress={onRetry}>
              {intl.formatMessage(m.tryAgain)}
            </Button>
          )
        }
      >
        {intl.formatMessage(body)}
      </Alert>
    </div>
  );
}
