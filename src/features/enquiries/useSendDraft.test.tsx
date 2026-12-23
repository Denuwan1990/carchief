import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RequestError, type RequestConfirmation } from '@/services';

import { RequestDraftsProvider } from './requestDrafts';
import { useSendDraft } from './useSendDraft';

const request = { message: 'Hello' };
const confirmation: RequestConfirmation = { reference: 'DEMO-Q-0001', isSimulated: true };
const unavailable = () => Promise.reject(new RequestError('unavailable', 'In this test.'));

/** A sender that gives the next answer to each attempt, and the key of each attempt. */
function sender(...answers: readonly (() => Promise<RequestConfirmation>)[]) {
  const queue = [...answers];
  const keys: string[] = [];
  const service = {
    submit: (_request: unknown, _signal: AbortSignal | undefined, key: string) => {
      keys.push(key);
      return queue.shift()?.() ?? Promise.resolve(confirmation);
    },
  };
  const { result } = renderHook(() => useSendDraft('quote:general', service), {
    wrapper: RequestDraftsProvider,
  });
  return { send: result.current, keys };
}

const codeOf = (attempt: Promise<unknown>) =>
  act(() =>
    attempt.then(
      () => 'confirmed',
      (error: unknown) => (error instanceof RequestError ? error.code : 'other'),
    ),
  );

describe('a draft that is sent again', () => {
  it.each([
    ['was answered', () => Promise.resolve(confirmation)],
    ['was cancelled', () => Promise.reject(new DOMException('Aborted', 'AbortError'))],
  ])('may have arrived when the visitor left while it was sending and it %s', async (_name, answer) => {
    const { send, keys } = sender(answer, unavailable);
    const left = new AbortController();
    const first = codeOf(send(request, left.signal));
    left.abort();
    await first;
    expect(await codeOf(send(request, new AbortController().signal))).toBe('unconfirmed');
    expect(new Set(keys).size).toBe(1);
  });

  it('is certain again when the request has changed', async () => {
    const lost = () => Promise.reject(new RequestError('unconfirmed', 'In this test.'));
    const { send, keys } = sender(lost, unavailable);
    const { signal } = new AbortController();
    expect(await codeOf(send(request, signal))).toBe('unconfirmed');
    expect(await codeOf(send({ message: 'Another' }, signal))).toBe('unavailable');
    expect(new Set(keys).size).toBe(2);
  });

  it('is decided when the service refuses it, because a stored request would have got its first answer', async () => {
    const lost = () => Promise.reject(new RequestError('unconfirmed', 'In this test.'));
    const gone = () => Promise.reject(new RequestError('vehicleNotAvailable', 'In this test.'));
    const { send, keys } = sender(lost, gone);
    const { signal } = new AbortController();
    expect(await codeOf(send(request, signal))).toBe('unconfirmed');
    expect(await codeOf(send(request, signal))).toBe('vehicleNotAvailable');
    expect(await codeOf(send(request, signal))).toBe('confirmed');
    expect(keys[2]).not.toBe(keys[0]);
  });
});
