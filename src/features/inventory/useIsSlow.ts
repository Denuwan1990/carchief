import { useEffect, useState } from 'react';

/** An answer within this time replaces the content directly, without a loading state that only flashes. */
export const SLOW_AFTER_MS = 300;

/** True once something has been pending for longer than a moment. */
export function useIsSlow(isPending: boolean): boolean {
  const [isSlow, setSlow] = useState(false);

  useEffect(() => {
    if (!isPending) return undefined;
    const timer = setTimeout(() => {
      setSlow(true);
    }, SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [isPending]);

  return isPending && isSlow;
}
