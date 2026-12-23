import { useCallback } from 'react';

import {
  RequestError,
  type RequestConfirmation,
  type RequestErrorCode,
  type RequestService,
} from '@/services';

import { useDiscardDraft, useSubmissionKeys } from './requestDrafts';

/** The service has decided about this request, so the next one is another request, even with the same text. */
const isDecided = (code: RequestErrorCode) => code === 'invalidRequest' || code === 'vehicleNotAvailable';

/** This attempt did not arrive, which says nothing about an earlier attempt with the same key. */
const isOnlyThisAttempt = (code: RequestErrorCode) => code === 'unavailable' || code === 'rateLimited';

/**
 * Sends a draft with its idempotency key. The key stays after an answer that
 * leaves the request open (lost, unavailable, too many) and when the visitor
 * leaves the page while it is sending, so the same draft sent again is the
 * same request. A confirmed request takes its draft and key with it.
 *
 * Once an attempt may have arrived, a later one that certainly did not cannot
 * make the request "not sent": it stays `unconfirmed` until the service decides.
 */
export function useSendDraft<T>(
  draftKey: string,
  service: RequestService<T>,
): (request: T, signal: AbortSignal) => Promise<RequestConfirmation> {
  const keys = useSubmissionKeys();
  const discardDraft = useDiscardDraft();
  return useCallback(
    async (request, signal) => {
      const key = keys.keyFor(draftKey, request);
      try {
        const confirmation = await service.submit(request, signal, key);
        // After a cancelled request the page has not shown an answer, so the draft and its key stay.
        if (signal.aborted) keys.markUnclear(draftKey, key);
        else discardDraft(draftKey);
        return confirmation;
      } catch (error) {
        const code = error instanceof RequestError ? error.code : 'unconfirmed';
        if (signal.aborted || code === 'unconfirmed') keys.markUnclear(draftKey, key);
        else if (isDecided(code)) keys.settle(draftKey);
        else if (isOnlyThisAttempt(code) && keys.mayHaveArrived(draftKey))
          throw new RequestError('unconfirmed', 'An earlier attempt may have arrived.');
        throw error;
      }
    },
    [service, keys, discardDraft, draftKey],
  );
}
