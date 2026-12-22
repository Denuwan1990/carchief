import { useState } from 'react';
import { useLocation } from 'react-router';

import type { SentRequest } from './useSimulatedSubmit';

/**
 * The confirmation to show on this visit to the page, or null for the form.
 * A link that opens the same page again starts a new request instead of
 * showing the old confirmation. Moving to a hash on the page (the skip link)
 * is not a new visit.
 */
export function useCurrentConfirmation<S>(sent: SentRequest<S> | null): SentRequest<S> | null {
  const { key, hash } = useLocation();
  const [visit, setVisit] = useState(key);
  const [arrival, setArrival] = useState<{ sent: SentRequest<S>; visit: string } | null>(null);
  // State is adjusted while rendering, so the form never flashes before its confirmation.
  if (hash === '' && visit !== key) setVisit(key);
  if (sent !== null && arrival?.sent !== sent) setArrival({ sent, visit });
  return arrival?.visit === visit ? arrival.sent : null;
}
