import { useCallback } from 'react';
import { useIntl } from 'react-intl';

import type { VehicleSpecificationItem } from '@/automotive';
import type { VehicleSummary } from '@/domain';

import { useCountryName } from '../locale';
import { vehicleMessages as m } from './messages';

/**
 * Every detail a preview shows, as labelled pairs in a fixed order. A value
 * the record does not have reads "Not stated" so the gap is visible, never
 * hidden or guessed.
 */
export function useVehicleDetails(): (vehicle: VehicleSummary) => VehicleSpecificationItem[] {
  const intl = useIntl();
  const countryName = useCountryName();
  return useCallback(
    (vehicle) => {
      const notStated = intl.formatMessage(m.notStated);
      const item = (id: string, label: string, value: string | null): VehicleSpecificationItem => ({
        id,
        label,
        value: value ?? notStated,
      });
      const { colour, steering, engineCc, sourceCountryCode } = vehicle;
      return [
        item('year', intl.formatMessage(m.yearLabel), String(vehicle.year)),
        item(
          'body',
          intl.formatMessage(m.bodyTypeLabel),
          intl.formatMessage(m.bodyTypeValue, { bodyType: vehicle.bodyType }),
        ),
        item(
          'mileage',
          intl.formatMessage(m.mileageLabel),
          intl.formatNumber(vehicle.mileageKm, { style: 'unit', unit: 'kilometer' }),
        ),
        item(
          'fuel',
          intl.formatMessage(m.fuelLabel),
          intl.formatMessage(m.fuelValue, { fuel: vehicle.fuel }),
        ),
        item(
          'transmission',
          intl.formatMessage(m.transmissionLabel),
          intl.formatMessage(m.transmissionValue, { transmission: vehicle.transmission }),
        ),
        item(
          'engine',
          intl.formatMessage(m.engineLabel),
          engineCc === undefined ? null : intl.formatMessage(m.engineValue, { engineCc }),
        ),
        item(
          'colour',
          intl.formatMessage(m.colourLabel),
          colour === undefined ? null : intl.formatMessage(m.colourValue, { colour }),
        ),
        item(
          'steering',
          intl.formatMessage(m.steeringLabel),
          steering === undefined ? null : intl.formatMessage(m.steeringValue, { steering }),
        ),
        item(
          'source',
          intl.formatMessage(m.sourceCountryLabel),
          sourceCountryCode === undefined ? null : countryName(sourceCountryCode),
        ),
        item(
          'location',
          intl.formatMessage(m.stockLocationLabel),
          countryName(vehicle.stockLocationCountryCode),
        ),
      ];
    },
    [intl, countryName],
  );
}
