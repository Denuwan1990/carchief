import { CircleCheck } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useIntl } from 'react-intl';

import type { RequestConfirmation as Confirmation } from '@/services';
import { Icon, LtrIsolate } from '@/ui';

import styles from './Enquiry.module.css';
import { useEnquiryServices } from './EnquiryServicesProvider';
import { enquiryMessages as m } from './messages';

export interface RequestConfirmationProps {
  readonly title: string;
  readonly confirmation: Confirmation;
  /** What CarChief does next, or would do in the live service, naming the vehicle and place where known. */
  readonly children: ReactNode;
  readonly actions?: ReactNode;
}

/**
 * True only when the request went to the live service and that service does not
 * call its answer a simulation. In every other case the page must not say that
 * CarChief received something.
 */
export function useIsReceived({ isSimulated }: Confirmation): boolean {
  return useEnquiryServices().requestMode === 'live' && !isSimulated;
}

/**
 * The confirmation of a request. Focus moves to its heading so the result is
 * announced. A demonstration says plainly where the request went, and that
 * CarChief did not get it.
 */
export function RequestConfirmation({ title, confirmation, children, actions }: RequestConfirmationProps) {
  const intl = useIntl();
  const { requestMode } = useEnquiryServices();
  const isReceived = useIsReceived(confirmation);
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  const referenceLabel = intl.formatMessage(isReceived ? m.reference : m.demoReference);
  return (
    <section className={styles.confirmation} aria-labelledby={headingId}>
      <Icon icon={CircleCheck} size={32} className={styles.confirmationIcon} />
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.confirmationTitle}>
        {title}
      </h2>
      <div className={styles.confirmationBody}>{children}</div>
      <p className={styles.reference}>
        {referenceLabel} <LtrIsolate>{confirmation.reference}</LtrIsolate>
      </p>
      {!isReceived && (
        <p className={styles.note}>{intl.formatMessage(requestMode === 'local' ? m.demoNote : m.testNote)}</p>
      )}
      {actions && <div className={styles.actions}>{actions}</div>}
    </section>
  );
}
