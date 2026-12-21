import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useGuardedRequest } from './useGuardedRequest';

interface Pending {
  readonly key: string;
  readonly signal: AbortSignal;
  readonly resolve: (value: string) => void;
  readonly reject: (error: Error) => void;
}

/** A request function whose calls stay pending until the test settles them, in any order. */
function controllable() {
  const calls: Pending[] = [];
  const run = (key: string, signal: AbortSignal) =>
    new Promise<string>((resolve, reject) => {
      // Deliberately ignores the signal, like a source that cannot cancel: the guard must still hold.
      calls.push({ key, signal, resolve, reject });
    });
  return { calls, run };
}

describe('useGuardedRequest', () => {
  it('is idle without a key', () => {
    const { run } = controllable();
    const { result } = renderHook(() => useGuardedRequest<string>(null, (signal) => run('none', signal)));
    expect(result.current.status).toBe('idle');
  });

  it('never lets an older response replace a newer one (older request finishes last)', async () => {
    const { calls, run } = controllable();
    const { result, rerender } = renderHook(
      ({ key }) => useGuardedRequest(key, (signal) => run(key, signal)),
      {
        initialProps: { key: 'toyota' },
      },
    );
    rerender({ key: 'suzuki' });
    const older = calls.find((call) => call.key === 'toyota');
    const newer = calls.find((call) => call.key === 'suzuki');
    expect(older?.signal.aborted).toBe(true);

    act(() => newer?.resolve('suzuki results'));
    await waitFor(() => {
      expect(result.current.data).toBe('suzuki results');
    });
    await act(async () => {
      older?.resolve('toyota results');
      await Promise.resolve();
    });
    expect(result.current.data).toBe('suzuki results');
    expect(result.current.status).toBe('ready');
  });

  it('reports an error and recovers on retry', async () => {
    const { calls, run } = controllable();
    const { result } = renderHook(() => useGuardedRequest('latest', (signal) => run('latest', signal)));
    act(() => calls.at(-1)?.reject(new Error('unavailable')));
    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    act(() => {
      result.current.retry();
    });
    expect(result.current.status).toBe('loading');
    act(() => calls.at(-1)?.resolve('vehicles'));
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(result.current.data).toBe('vehicles');
  });

  it('keeps the previous data visible while a new request loads', async () => {
    const { calls, run } = controllable();
    const { result, rerender } = renderHook(
      ({ key }) => useGuardedRequest(key, (signal) => run(key, signal)),
      {
        initialProps: { key: 'a' },
      },
    );
    act(() => calls.at(-1)?.resolve('first'));
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    rerender({ key: 'b' });
    expect(result.current.status).toBe('loading');
    expect(result.current.data).toBe('first');
  });

  it('ignores an AbortError from a cancelled request', async () => {
    const { calls, run } = controllable();
    const { result, rerender } = renderHook(
      ({ key }) => useGuardedRequest(key, (signal) => run(key, signal)),
      {
        initialProps: { key: 'a' },
      },
    );
    rerender({ key: 'b' });
    await act(async () => {
      calls[0]?.reject(new DOMException('cancelled', 'AbortError'));
      await Promise.resolve();
    });
    expect(result.current.status).toBe('loading');
  });
});
