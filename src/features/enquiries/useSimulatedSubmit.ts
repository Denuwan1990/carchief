import { useCallback, useEffect, useRef, useState } from 'react';

import { RequestError, type RequestConfirmation, type RequestErrorCode, type RequestField } from '@/services';

export type SubmitStatus = 'idle' | 'sending' | 'failed' | 'sent';

/** A confirmation together with what it confirms. */
export interface SentRequest<S> {
  readonly confirmation: RequestConfirmation;
  /** What was submitted, fixed at that moment. Holds no contact details. */
  readonly snapshot: S;
}

/** Why the last request failed. An error of an unknown kind is `unconfirmed`: it may have arrived. */
export interface SubmitFailure {
  readonly code: RequestErrorCode;
  readonly fields: readonly RequestField[];
}

const failureFrom = (error: unknown): SubmitFailure =>
  error instanceof RequestError
    ? { code: error.code, fields: error.fields }
    : { code: 'unconfirmed', fields: [] };

export interface SimulatedSubmit<T, S> {
  readonly status: SubmitStatus;
  /** Set after a failed request, and kept while the next attempt is sending so its message can stay in place. */
  readonly failure: SubmitFailure | null;
  /** Set once a request succeeds. Later edits to the form or shared preferences never change it. */
  readonly sent: SentRequest<S> | null;
  /**
   * Sends the request. `snapshot` is the part the confirmation will show.
   * Ignored while a request is already sending, so a double press sends once.
   */
  readonly submit: (request: T, snapshot: S) => void;
  /** Cancels a pending request and forgets the last outcome. */
  readonly reset: () => void;
}

/**
 * Runs one simulated request at a time. A ref (not state) guards against a
 * second submit in the same event, and the request is aborted when the form
 * unmounts so a late answer never updates a page the buyer has left.
 */
export function useSimulatedSubmit<T, S>(
  send: (request: T, signal: AbortSignal) => Promise<RequestConfirmation>,
): SimulatedSubmit<T, S> {
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [sent, setSent] = useState<SentRequest<S> | null>(null);
  const [failure, setFailure] = useState<SubmitFailure | null>(null);
  const inFlight = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      inFlight.current?.abort();
    },
    [],
  );

  const submit = useCallback(
    (request: T, snapshot: S) => {
      if (inFlight.current !== null) return;
      const controller = new AbortController();
      inFlight.current = controller;
      setStatus('sending');
      send(request, controller.signal).then(
        (confirmation) => {
          if (controller.signal.aborted) return;
          inFlight.current = null;
          setSent({ confirmation, snapshot });
          setFailure(null);
          setStatus('sent');
        },
        (error: unknown) => {
          if (controller.signal.aborted) return;
          inFlight.current = null;
          setFailure(failureFrom(error));
          setStatus('failed');
        },
      );
    },
    [send],
  );

  const reset = useCallback(() => {
    inFlight.current?.abort();
    inFlight.current = null;
    setSent(null);
    setFailure(null);
    setStatus('idle');
  }, []);

  return { status, failure, sent, submit, reset };
}
