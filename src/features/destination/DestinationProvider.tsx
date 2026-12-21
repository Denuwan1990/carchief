import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  changeDestinationCountry,
  choosePort,
  type CountryChange,
  type DestinationSelection,
  type Port,
} from '@/domain';

export interface DestinationState {
  readonly selection: DestinationSelection;
  /** The chosen port, or null. */
  readonly port: Port | null;
  /** ISO codes of the example destination countries, in display order. */
  readonly countries: readonly string[];
  readonly portsFor: (countryCode: string | null) => readonly Port[];
  /** Changes the country; a port from another country is cleared (reported so it can be announced). */
  readonly setCountry: (countryCode: string | null) => CountryChange;
  /** Chooses a port and its country; null clears only the port. */
  readonly setPort: (portId: string | null) => void;
  readonly clear: () => void;
}

const DestinationContext = createContext<DestinationState | null>(null);

export interface DestinationProviderProps {
  readonly countries: readonly string[];
  readonly ports: readonly Port[];
  readonly initialSelection?: DestinationSelection | undefined;
  readonly children: ReactNode;
}

const none: DestinationSelection = { countryCode: null, portId: null };

/**
 * Owner of the visitor's destination (header, phone bar, shipping section and
 * card estimates read the same value). Session only; never put in the URL
 * unless it scopes a search, and not persisted.
 */
export function DestinationProvider({
  countries,
  ports,
  initialSelection = none,
  children,
}: DestinationProviderProps) {
  const [selection, setSelection] = useState<DestinationSelection>(initialSelection);
  const latest = useRef(selection);

  const update = useCallback((next: DestinationSelection) => {
    latest.current = next;
    setSelection(next);
  }, []);

  const setCountry = useCallback(
    (countryCode: string | null) => {
      const change = changeDestinationCountry(latest.current, countryCode, ports);
      update(change.selection);
      return change;
    },
    [ports, update],
  );

  const setPort = useCallback(
    (portId: string | null) => {
      if (portId === null) {
        update({ ...latest.current, portId: null });
        return;
      }
      const next = choosePort(latest.current, portId, ports);
      if (next !== null) update(next);
    },
    [ports, update],
  );

  const clear = useCallback(() => {
    update(none);
  }, [update]);

  const value = useMemo<DestinationState>(
    () => ({
      selection,
      port: ports.find((candidate) => candidate.id === selection.portId) ?? null,
      countries,
      portsFor: (countryCode) =>
        countryCode === null ? ports : ports.filter((candidate) => candidate.countryCode === countryCode),
      setCountry,
      setPort,
      clear,
    }),
    [selection, ports, countries, setCountry, setPort, clear],
  );

  return <DestinationContext value={value}>{children}</DestinationContext>;
}

export function useDestination(): DestinationState {
  const value = use(DestinationContext);
  if (value === null) throw new Error('useDestination must be used inside DestinationProvider');
  return value;
}
