import { useCallback, useState } from 'react';
import { useLocation } from 'react-router';

/**
 * State that ends when the visitor goes to another address: null at first and
 * after every navigation. The header and the compare tray stay on screen
 * between pages, so what they opened must not stay open over the next page,
 * nor come back with the Back button.
 */
export function useUntilNavigation<T>(): readonly [T | null, (value: T | null) => void] {
  const { key } = useLocation();
  const [held, setHeld] = useState<{ readonly value: T; readonly key: string } | null>(null);
  // Adjusted while rendering, not in an effect: the next page never paints with the old dialog.
  if (held !== null && held.key !== key) setHeld(null);
  const set = useCallback(
    (value: T | null) => {
      setHeld(value === null ? null : { value, key });
    },
    [key],
  );
  return [held?.key === key ? held.value : null, set];
}
