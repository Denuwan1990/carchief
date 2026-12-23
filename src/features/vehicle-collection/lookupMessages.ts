import { defineMessages, type NoMessageValues } from 'react-intl';

type None = NoMessageValues;

/** Messages for compared and saved vehicles that could not be loaded or are not listed any more. */
export const lookupMessages = defineMessages<{
  failed: { count: number };
  failedItem: None;
  missingItem: None;
  remove: { stockId: string };
  retry: None;
  retrying: None;
}>({
  failed: {
    id: 'lookup.failed',
    defaultMessage:
      '{count, plural, one {# vehicle could not be loaded.} other {# vehicles could not be loaded.}}',
  },
  failedItem: { id: 'lookup.failedItem', defaultMessage: 'Could not be loaded' },
  missingItem: { id: 'lookup.missingItem', defaultMessage: 'No longer listed' },
  remove: { id: 'lookup.remove', defaultMessage: 'Remove {stockId}' },
  retry: { id: 'lookup.retry', defaultMessage: 'Try again' },
  retrying: { id: 'lookup.retrying', defaultMessage: 'Loading' },
});
