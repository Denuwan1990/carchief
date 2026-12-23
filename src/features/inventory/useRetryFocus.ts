import { useEffect, useRef, type RefObject } from 'react';

import type { GuardedRequest } from './useGuardedRequest';

/**
 * Try again that keeps the keyboard in place. When it works, the pressed
 * button is gone: focus moves to `target`, unless the visitor has already
 * moved it somewhere else.
 */
export function useRetryFocus(
  { status, isRetrying, retry }: Pick<GuardedRequest<unknown>, 'status' | 'isRetrying' | 'retry'>,
  target: RefObject<HTMLElement | null> | undefined,
): () => void {
  const wasPressed = useRef(false);

  useEffect(() => {
    if (!wasPressed.current || isRetrying || status === 'loading') return;
    wasPressed.current = false;
    if (status === 'ready' && document.activeElement === document.body) {
      target?.current?.focus({ preventScroll: true });
    }
  }, [status, isRetrying, target]);

  return () => {
    wasPressed.current = true;
    retry();
  };
}
