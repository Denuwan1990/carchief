import { useIntl } from 'react-intl';

import { Alert, Button, useAnswerCount } from '@/ui';

import type { VehicleLookup } from '../inventory';
import { lookupMessages as m } from './lookupMessages';

export interface LookupFailureProps {
  readonly lookup: VehicleLookup;
  readonly onRetry: () => void;
}

/**
 * Says how many compared or saved vehicles could not be loaded, with Try
 * again. It stays in place while the retry runs, so the button keeps focus.
 */
export function LookupFailure({ lookup, onRetry }: LookupFailureProps) {
  const intl = useIntl();
  const answers = useAnswerCount(lookup.isRetrying);
  if (lookup.failed.length === 0) return null;
  return (
    <Alert
      tone="error"
      isUrgent
      action={
        <Button
          variant="secondary"
          size="sm"
          isPending={lookup.isRetrying}
          pendingLabel={intl.formatMessage(m.retrying)}
          onPress={() => {
            if (!lookup.isRetrying) onRetry();
          }}
        >
          {intl.formatMessage(m.retry)}
        </Button>
      }
    >
      <span key={answers}>{intl.formatMessage(m.failed, { count: lookup.failed.length })}</span>
    </Alert>
  );
}
