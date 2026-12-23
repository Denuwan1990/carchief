/** A port of discharge. */
export interface Port {
  /** A UN/LOCODE-style code. */
  readonly id: string;
  /** English name from the service, shown when the interface has no translated name for the code. */
  readonly name?: string | undefined;
  /** ISO 3166-1 alpha-2 code of the destination country. */
  readonly countryCode: string;
}

export interface DestinationSelection {
  readonly countryCode: string | null;
  readonly portId: string | null;
}

export function isPortCompatible(portId: string, countryCode: string, ports: readonly Port[]): boolean {
  return ports.some((port) => port.id === portId && port.countryCode === countryCode);
}

export interface CountryChange {
  readonly selection: DestinationSelection;
  /** True when a previously chosen port was removed because it belongs to another country. */
  readonly portCleared: boolean;
}

/** Changes the country and clears a port that does not belong to it, so a quote never pairs a country with a foreign port. */
export function changeDestinationCountry(
  current: DestinationSelection,
  countryCode: string | null,
  ports: readonly Port[],
): CountryChange {
  const keepPort =
    countryCode !== null && current.portId !== null && isPortCompatible(current.portId, countryCode, ports);
  const portId = keepPort ? current.portId : null;
  return {
    selection: { countryCode, portId },
    portCleared: current.portId !== null && portId === null,
  };
}

/** Chooses a port and sets its country; returns null for an unknown port. */
export function choosePort(
  _current: DestinationSelection,
  portId: string,
  ports: readonly Port[],
): DestinationSelection | null {
  const port = ports.find((candidate) => candidate.id === portId);
  return port ? { countryCode: port.countryCode, portId: port.id } : null;
}
