import { X } from 'lucide-react';
import { useState } from 'react';
import { useIntl } from 'react-intl';

import { Button, Select } from '@/ui';

import styles from './DestinationFields.module.css';
import { useDestination } from './DestinationProvider';
import { destinationMessages as m } from './messages';
import { useDestinationNames } from './useDestinationNames';

export interface DestinationFieldsProps {
  readonly className?: string | undefined;
  /** Prefix for stable field ids (`{prefix}-country`, `{prefix}-port`), so an error summary can link to them. */
  readonly idPrefix?: string | undefined;
  /** Marks the country required, for example in a request form. */
  readonly isRequired?: boolean | undefined;
  /** Whether the port is required too. Defaults to `isRequired`. */
  readonly isPortRequired?: boolean | undefined;
  /** Visually hidden text added to required labels, for example "required". */
  readonly requiredLabel?: string | undefined;
  readonly countryErrorMessage?: string | undefined;
  readonly portErrorMessage?: string | undefined;
}

/**
 * Country and port of arrival. Changing the country clears a port
 * from another country and says so in a status line that is always present,
 * so the change is announced once.
 */
export function DestinationFields({
  className,
  idPrefix,
  isRequired = false,
  isPortRequired = isRequired,
  requiredLabel,
  countryErrorMessage,
  portErrorMessage,
}: DestinationFieldsProps) {
  const intl = useIntl();
  const destination = useDestination();
  const { countryName, portName, placeName } = useDestinationNames();
  const [status, setStatus] = useState('');
  const country = destination.selection.countryCode;

  const countryOptions = destination.countries
    .map((code) => ({ value: code, label: countryName(code) }))
    .sort((a, b) => a.label.localeCompare(b.label, intl.locale));
  const portOptions = destination
    .portsFor(country)
    .map((port) => ({ value: port.id, label: country === null ? placeName(port) : portName(port) }));

  return (
    <div className={className}>
      <p className={styles.hint}>{intl.formatMessage(m.hint)}</p>
      <div className={styles.fields}>
        <Select
          id={idPrefix === undefined ? undefined : `${idPrefix}-country`}
          isRequired={isRequired}
          requiredLabel={requiredLabel}
          errorMessage={countryErrorMessage}
          label={intl.formatMessage(m.country)}
          placeholder={intl.formatMessage(m.anyCountry)}
          options={countryOptions}
          value={country ?? ''}
          onChange={(value) => {
            const change = destination.setCountry(value === '' ? null : value);
            if (change.portCleared && value !== '') {
              setStatus(intl.formatMessage(m.portCleared, { country: countryName(value) }));
            } else {
              setStatus('');
            }
          }}
        />
        <Select
          id={idPrefix === undefined ? undefined : `${idPrefix}-port`}
          isRequired={isPortRequired}
          requiredLabel={requiredLabel}
          errorMessage={portErrorMessage}
          label={intl.formatMessage(m.port)}
          placeholder={intl.formatMessage(m.anyPort)}
          options={portOptions}
          value={destination.selection.portId ?? ''}
          onChange={(value) => {
            destination.setPort(value === '' ? null : value);
            const port = destination.portsFor(null).find((candidate) => candidate.id === value);
            setStatus(port === undefined ? '' : intl.formatMessage(m.portChosen, { place: placeName(port) }));
          }}
        />
      </div>
      <p role="status" className={styles.status}>
        {status}
      </p>
      {(country !== null || destination.port !== null) && (
        <Button
          variant="text"
          size="sm"
          startIcon={X}
          onPress={() => {
            destination.clear();
            setStatus(intl.formatMessage(m.destinationCleared));
          }}
        >
          {intl.formatMessage(m.clear)}
        </Button>
      )}
    </div>
  );
}
