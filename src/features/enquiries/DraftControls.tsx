import { Eraser } from 'lucide-react';
import { useId, useState } from 'react';
import { useIntl } from 'react-intl';

import { Alert, Button, Dialog } from '@/ui';

import { useToast } from '../announcements';
import styles from './Enquiry.module.css';
import { enquiryMessages as m } from './messages';

/**
 * Says that the values in the form come from earlier in the visit, so nobody
 * is surprised by them. A draft that was sent without a final answer is never
 * called unsent, because the service may already have it.
 */
export function RestoredDraftNotice({ wasSent }: { readonly wasSent: boolean }) {
  const intl = useIntl();
  return <Alert tone="info">{intl.formatMessage(wasSent ? m.draftTried : m.draftRestored)}</Alert>;
}

export interface DraftControlsProps {
  /** False when the form holds nothing to clear, or while it is being sent. */
  readonly canClear: boolean;
  readonly onClear: () => void;
}

/**
 * How long the form is kept, and the way to remove it now. Clearing cannot be
 * undone (an Undo would keep the details it promises to remove), so it asks
 * first. The button stays in place when there is nothing to clear, so focus
 * has somewhere to return to.
 */
export function DraftControls({ canClear, onClear }: DraftControlsProps) {
  const intl = useIntl();
  const { notify, dismissPassing } = useToast();
  const noteId = useId();
  const [isAsking, setIsAsking] = useState(false);
  const clearLabel = intl.formatMessage(m.draftClear);

  return (
    <div className={styles.draft}>
      <p id={noteId} className={styles.hint}>
        {intl.formatMessage(m.privacyNote)}
      </p>
      <Button
        variant="outline"
        size="sm"
        startIcon={Eraser}
        describedBy={noteId}
        isUnavailable={!canClear}
        onPress={() => {
          dismissPassing();
          setIsAsking(true);
        }}
      >
        {clearLabel}
      </Button>
      <Dialog
        isOpen={isAsking}
        onOpenChange={setIsAsking}
        size="sm"
        title={intl.formatMessage(m.draftClearTitle)}
        closeLabel={intl.formatMessage(m.draftDialogClose)}
        footer={(close) => (
          <div className={styles.actions}>
            <Button
              onPress={() => {
                close();
                onClear();
                notify({ topic: 'draft', tone: 'success', message: intl.formatMessage(m.draftCleared) });
              }}
            >
              {clearLabel}
            </Button>
            <Button variant="outline" onPress={close}>
              {intl.formatMessage(m.draftKeep)}
            </Button>
          </div>
        )}
      >
        <p>{intl.formatMessage(m.draftClearBody)}</p>
      </Dialog>
    </div>
  );
}
