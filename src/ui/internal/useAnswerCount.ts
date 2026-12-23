import { useState } from 'react';

/**
 * Counts how often something pending has ended. As the `key` of a message
 * inside an alert, it writes the same text again after a repeated failure, so
 * a screen reader announces it again. The alert and its button stay in place.
 */
export function useAnswerCount(isPending: boolean): number {
  const [state, setState] = useState({ isPending, count: 0 });
  if (state.isPending !== isPending) {
    setState({ isPending, count: isPending ? state.count : state.count + 1 });
  }
  return state.count;
}
