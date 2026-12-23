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

/**
 * Sends a draft with its idempotency key. The key stays after an answer that
 * leaves the request open (lost, unavailable, too many) and when the visitor
 * leaves the page while it is sending, so the same draft sent again is the
 * same request. A confirmed request takes its draft and key with it.
 */
export function useSendDraft<T>(
  draftKey: string,
  service: RequestService<T>,
): (request: T, signal: AbortSignal) => Promise<RequestConfirmation> {
  const keys = useSubmissionKeys();
  const discardDraft = useDiscardDraft();
  return useCallback(
    async (request, signal) => {
      try {
        const confirmation = await service.submit(request, signal, keys.keyFor(draftKey, request));
        // After a cancelled request the page has not shown an answer, so the draft and its key stay.
        if (!signal.aborted) discardDraft(draftKey);
        return confirmation;
      } catch (error) {
        if (!signal.aborted && error instanceof RequestError && isDecided(error.code)) keys.settle(draftKey);
        throw error;
      }
    },
    [service, keys, discardDraft, draftKey],
  );
}
