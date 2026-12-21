import { defineMessages } from 'react-intl';

export const outcomeMessages = defineMessages<{
  saved: { title: string; stockId: string };
  removed: { title: string; stockId: string };
  compareAdded: { title: string; stockId: string; count: number; limit: number };
  compareRemoved: { title: string; stockId: string };
  compareFull: { limit: number };
  notify: { stockId: string };
}>({
  saved: { id: 'outcome.saved', defaultMessage: '{title}, {stockId}, saved to your shortlist' },
  removed: { id: 'outcome.removed', defaultMessage: '{title}, {stockId}, removed from your shortlist' },
  compareAdded: {
    id: 'outcome.compareAdded',
    defaultMessage: '{title}, {stockId}, added to the comparison ({count} of {limit})',
  },
  compareRemoved: {
    id: 'outcome.compareRemoved',
    defaultMessage: '{title}, {stockId}, removed from the comparison',
  },
  compareFull: {
    id: 'outcome.compareFull',
    defaultMessage: 'Comparison is full ({limit} of {limit}). Remove a vehicle to add another.',
  },
  notify: {
    id: 'outcome.notify',
    defaultMessage:
      'Availability alerts are simulated in this demonstration. Nothing was sent for {stockId}.',
  },
});
