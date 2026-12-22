import { Info, Send } from 'lucide-react';
import { useId } from 'react';
import { useIntl } from 'react-intl';

import { Button, Icon } from '@/ui';

import styles from './Enquiry.module.css';
import { enquiryMessages as m } from './messages';

export interface RequestActionsProps {
  /** Submit button text, for example "Send quote request". */
  readonly submitLabel: string;
  readonly isSending: boolean;
}

/**
 * The end of a request form: what sending does in this demonstration, then the
 * submit button. The note comes before the button and is linked to it, so it is
 * known before anything is sent, on screen and to assistive technology.
 */
export function RequestActions({ submitLabel, isSending }: RequestActionsProps) {
  const intl = useIntl();
  const noteId = useId();
  return (
    <div className={styles.submit}>
      <p id={noteId} className={styles.demoBeforeSend}>
        <Icon icon={Info} size={20} />
        <span>{intl.formatMessage(m.demoBeforeSend)}</span>
      </p>
      <Button
        type="submit"
        startIcon={Send}
        describedBy={noteId}
        isPending={isSending}
        pendingLabel={intl.formatMessage(m.sending)}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
