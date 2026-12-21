import { useCallback } from 'react';
import { useIntl } from 'react-intl';

import type { Port } from '@/domain';

import { destinationMessages as m } from './messages';

export interface DestinationNames {
  readonly portName: (port: Port | string) => string;
  /** Country name in the interface language (Intl display names). */
  readonly countryName: (countryCode: string) => string;
  /** "Hambantota, Sri Lanka". */
  readonly placeName: (port: Port) => string;
}

/** Localised names for ports and destination countries. */
export function useDestinationNames(): DestinationNames {
  const intl = useIntl();
  const portName = useCallback(
    (port: Port | string) =>
      intl.formatMessage(m.portName, { port: typeof port === 'string' ? port : port.id }),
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
