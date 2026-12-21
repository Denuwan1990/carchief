import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

export type RequestStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface GuardedRequest<T> {
  readonly status: RequestStatus;
  /** The latest successful result. Kept while a newer request loads, so content does not flash away. */
  readonly data: T | undefined;
  readonly retry: () => void;
}

interface Settled<T> {
  /** Which request (key and attempt) this answer belongs to. */
  readonly token: string;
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
    if (token === null) return undefined;
    const current = ++sequence.current;
    const controller = new AbortController();
    runRequest(controller.signal).then(
      (data) => {
        if (current === sequence.current) setSettled({ token, status: 'ready', data });
      },
      (error: unknown) => {
        if (current !== sequence.current || isAbort(error)) return;
        setSettled((previous) => ({ token, status: 'error', data: previous?.data }));
      },
    );
    return () => {
      controller.abort();
    };
  }, [token]);

  const retry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  if (token === null) return { status: 'idle', data: undefined, retry };
  if (settled?.token === token) return { status: settled.status, data: settled.data, retry };
  return { status: 'loading', data: settled?.data, retry };
}
