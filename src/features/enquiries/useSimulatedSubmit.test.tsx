import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RequestError, type RequestConfirmation } from '@/services';

import { useSimulatedSubmit } from './useSimulatedSubmit';

const confirmation: RequestConfirmation = { reference: 'DEMO-Q-0001', isSimulated: true };

describe('useSimulatedSubmit', () => {
  it('goes from sending to sent with the confirmation', async () => {
    const send = vi.fn(() => Promise.resolve(confirmation));
    const { result } = renderHook(() => useSimulatedSubmit(send));
    act(() => {
      result.current.submit('request', 'snapshot');
    });
    expect(result.current.status).toBe('sending');
    await waitFor(() => {
      expect(result.current.status).toBe('sent');
    });
    expect(result.current.sent).toEqual({ confirmation, snapshot: 'snapshot' });
  });

  it('ignores a second submit while the first is sending', async () => {
    let resolve: (value: RequestConfirmation) => void = () => undefined;
    const send = vi.fn(
      () =>
        new Promise<RequestConfirmation>((done) => {
          resolve = done;
        }),
    );
    const { result } = renderHook(() => useSimulatedSubmit(send));
    act(() => {
      result.current.submit('first', 'first snapshot');
      result.current.submit('second', 'second snapshot');
    });
    expect(send).toHaveBeenCalledTimes(1);
    await act(async () => {
      resolve(confirmation);
      await Promise.resolve();
    });
    expect(result.current.status).toBe('sent');
    // The confirmation belongs to the request that was sent, not to the ignored one.
    expect(result.current.sent?.snapshot).toBe('first snapshot');
  });

  it('reports a failure and allows a retry', async () => {
    const send = vi
      .fn<(request: string, signal: AbortSignal) => Promise<RequestConfirmation>>()
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce(confirmation);
    const { result } = renderHook(() => useSimulatedSubmit(send));
    act(() => {
      result.current.submit('request', 'snapshot');
    });
    await waitFor(() => {
      expect(result.current.status).toBe('failed');
    });
    act(() => {
      result.current.submit('request', 'snapshot');
    });
    await waitFor(() => {
      expect(result.current.status).toBe('sent');
    });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('gives the reason of a failure, and forgets it on success', async () => {
    const send = vi
      .fn<(request: string, signal: AbortSignal) => Promise<RequestConfirmation>>()
      .mockRejectedValueOnce(new RequestError('invalidRequest', 'Refused.', ['email']))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(confirmation);
    const { result } = renderHook(() => useSimulatedSubmit(send));
    const submit = () => {
      act(() => {
        result.current.submit('request', 'snapshot');
      });
    };
    expect(result.current.failure).toBeNull();
    submit();
    await waitFor(() => {
      expect(result.current.failure).toEqual({ code: 'invalidRequest', fields: ['email'] });
    });
    submit();
    await waitFor(() => {
      expect(result.current.failure).toEqual({ code: 'unconfirmed', fields: [] });
    });
    submit();
    await waitFor(() => {
      expect(result.current.status).toBe('sent');
    });
    expect(result.current.failure).toBeNull();
  });

  it('aborts the request when the form goes away', () => {
    let seen: AbortSignal | undefined;
    const send = vi.fn((_request: string, signal: AbortSignal) => {
      seen = signal;
      return new Promise<RequestConfirmation>(() => undefined);
    });
    const { result, unmount } = renderHook(() => useSimulatedSubmit(send));
    act(() => {
      result.current.submit('request', 'snapshot');
    });
    unmount();
    expect(seen?.aborted).toBe(true);
  });
});
