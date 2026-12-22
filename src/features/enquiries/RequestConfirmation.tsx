import { CircleCheck } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useIntl } from 'react-intl';

import type { RequestConfirmation as Confirmation } from '@/services';
import { Icon, LtrIsolate } from '@/ui';

import styles from './Enquiry.module.css';
import { enquiryMessages as m } from './messages';

export interface RequestConfirmationProps {
  readonly title: string;
  readonly confirmation: Confirmation;
  /** What the live service would do next, naming the vehicle and place where known. */
  readonly children: ReactNode;
  readonly actions?: ReactNode;
}

/**
 * Simulated confirmation. Focus moves to its heading so the result is
 * announced, and it says plainly that nothing was sent or stored.
 */
export function RequestConfirmation({ title, confirmation, children, actions }: RequestConfirmationProps) {
  const intl = useIntl();
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  return (
    <section className={styles.confirmation} aria-labelledby={headingId}>
      <Icon icon={CircleCheck} size={32} className={styles.confirmationIcon} />
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.confirmationTitle}>
        {title}
      </h2>
      <div className={styles.confirmationBody}>{children}</div>
      <p className={styles.reference}>
        {intl.formatMessage(m.reference)} <LtrIsolate>{confirmation.reference}</LtrIsolate>
      </p>
      <p className={styles.note}>{intl.formatMessage(m.demoNote)}</p>
      {actions && <div className={styles.actions}>{actions}</div>}
    </section>
  );
}
