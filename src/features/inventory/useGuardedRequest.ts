import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

export type RequestStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface GuardedRequest<T> {
  readonly status: RequestStatus;
  /** The latest successful result. Kept while a newer request loads, so content does not flash away. */
  readonly data: T | undefined;
  /** True while Try again runs for the same key, so a page can keep the error, and the focus, in place. */
  readonly isRetrying: boolean;
  readonly retry: () => void;
}

interface Settled<T> {
  /** Which request (key and attempt) this answer belongs to. */
  readonly token: string;
  readonly key: string;
  readonly status: 'ready' | 'error';
  readonly data: T | undefined;
}

const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/**
 * Runs `request` whenever `key` changes and keeps only the newest answer
 *. The previous request is aborted, and a sequence number drops any
 * response that still arrives late, so an older search can never overwrite
 * newer results even when a source ignores the abort signal.
 */
export function useGuardedRequest<T>(
  key: string | null,
  request: (signal: AbortSignal) => Promise<T>,
): GuardedRequest<T> {
  const runRequest = useEffectEvent((signal: AbortSignal) => request(signal));
  const sequence = useRef(0);
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const token = key === null ? null : `${key}#${String(attempt)}`;

  useEffect(() => {
    if (key === null || token === null) return undefined;
    const current = ++sequence.current;
    const controller = new AbortController();
    runRequest(controller.signal).then(
      (data) => {
        if (current === sequence.current) setSettled({ token, key, status: 'ready', data });
      },
      (error: unknown) => {
        if (current !== sequence.current || isAbort(error)) return;
        setSettled((previous) => ({ token, key, status: 'error', data: previous?.data }));
      },
    );
    return () => {
      controller.abort();
    };
  }, [key, token]);

  const retry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  if (token === null) return { status: 'idle', data: undefined, isRetrying: false, retry };
  if (settled?.token === token) {
    return { status: settled.status, data: settled.data, isRetrying: false, retry };
  }
  // The same key without an answer yet means that its earlier attempt has settled: this is a retry.
  return { status: 'loading', data: settled?.data, isRetrying: settled?.key === key, retry };
}
