import { useCallback, useState } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

interface Held<T> {
  readonly value: T;
  readonly key: string;
  readonly pathname: string;
  readonly search: string;
}

/**
 * State that ends when the visitor goes to another address: null at first and
 * after every navigation. The header and the compare tray stay on screen
 * between pages, so what they opened must not stay open over the next page,
 * nor come back with the Back button. A correction of the address (a replaced
 * entry with another search on the same page, for example when a late answer
 * says that page 99 does not exist) is not a step of the visitor and ends nothing.
 */
export function useUntilNavigation<T>(): readonly [T | null, (value: T | null) => void] {
  const { key, pathname, search } = useLocation();
  const navigationType = useNavigationType();
  const [held, setHeld] = useState<Held<T> | null>(null);
  const isCorrection =
    navigationType === NavigationType.Replace && held?.pathname === pathname && held.search !== search;
  const isCurrent = held !== null && (held.key === key || isCorrection);
  // Adjusted while rendering, not in an effect: the next page never paints with the old dialog.
  if (held !== null && held.key !== key) setHeld(isCorrection ? { ...held, key, search } : null);
  const set = useCallback(
    (value: T | null) => {
      setHeld(value === null ? null : { value, key, pathname, search });
    },
    [key, pathname, search],
  );
  return [isCurrent ? held.value : null, set];
}
