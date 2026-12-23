import { useCallback } from 'react';
import { useIntl } from 'react-intl';

import type { Port } from '@/domain';

import { destinationMessages as m } from './messages';

export interface DestinationNames {
  /** The translated name, else the name from the service, else the port code. */
  readonly portName: (port: Port) => string;
  /** Country name in the interface language (Intl display names). */
  readonly countryName: (countryCode: string) => string;
  /** "Hambantota, Sri Lanka". */
  readonly placeName: (port: Port) => string;
}

/** Localised names for ports and destination countries. */
export function useDestinationNames(): DestinationNames {
  const intl = useIntl();
  const portName = useCallback(
    (port: Port) => {
      const translated = intl.formatMessage(m.portName, { port: port.id });
      // The message answers with the code itself when it has no name for it.
      return translated === port.id ? (port.name ?? port.id) : translated;
    },
    [intl],
  );
  const countryName = useCallback(
    (countryCode: string) => intl.formatDisplayName(countryCode, { type: 'region' }) ?? countryCode,
    [intl],
  );
  const placeName = useCallback(
    (port: Port) =>
      intl.formatMessage(m.place, { port: portName(port), country: countryName(port.countryCode) }),
    [intl, portName, countryName],
  );
  return { portName, countryName, placeName };
}
