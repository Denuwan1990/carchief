import { isPortCompatible, type DestinationSelection, type Port } from './destinations';

/** Keeps one small preference between page loads. `null` means nothing usable is stored. */
export interface ValueStore<T> {
  readonly load: () => T | null;
  /** Null forgets the value. */
  readonly save: (value: T | null) => void;
}

export interface DestinationOptions {
  /** Codes of the countries the site offers. */
  readonly countries: readonly string[];
  readonly ports: readonly Port[];
}

/**
 * Turns whatever was found in storage into a destination the site still
 * offers. A port that is unknown or belongs to another country is dropped and
 * the country stays, the same rule as when a visitor changes the country.
 */
export function restoreDestination(
  stored: unknown,
  { countries, ports }: DestinationOptions,
): DestinationSelection | null {
  if (typeof stored !== 'object' || stored === null) return null;
  const { countryCode, portId } = stored as Record<string, unknown>;
  if (typeof countryCode !== 'string' || !countries.includes(countryCode)) return null;
  const isPortKept = typeof portId === 'string' && isPortCompatible(portId, countryCode, ports);
  return { countryCode, portId: isPortKept ? portId : null };
}
