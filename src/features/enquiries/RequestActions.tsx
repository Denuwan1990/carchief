import { Info, Send } from 'lucide-react';
import { useId } from 'react';
import { useIntl } from 'react-intl';

import { Button, Icon } from '@/ui';

import styles from './Enquiry.module.css';
import { useEnquiryServices } from './EnquiryServicesProvider';
import { enquiryMessages as m } from './messages';

export interface RequestActionsProps {
  /** Submit button text, for example "Send quote request". */
  readonly submitLabel: string;
  readonly isSending: boolean;
}

/** Where a request goes, unless it goes to CarChief. */
const notes = { local: m.demoBeforeSend, testSystem: m.testBeforeSend, live: null } as const;

/**
 * The end of a request form: what sending does in this demonstration, then the
 * submit button. The note comes before the button and is linked to it, so it is
 * known before anything is sent, on screen and to assistive technology.
 */
export function RequestActions({ submitLabel, isSending }: RequestActionsProps) {
  const intl = useIntl();
  const noteId = useId();
  const note = notes[useEnquiryServices().requestMode];
  return (
    <div className={styles.submit}>
      {note !== null && (
        <p id={noteId} className={styles.demoBeforeSend}>
          <Icon icon={Info} size={20} />
          <span>{intl.formatMessage(note)}</span>
        </p>
      )}
      <Button
        type="submit"
        startIcon={Send}
        describedBy={note === null ? undefined : noteId}
        isPending={isSending}
        pendingLabel={intl.formatMessage(m.sending)}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
