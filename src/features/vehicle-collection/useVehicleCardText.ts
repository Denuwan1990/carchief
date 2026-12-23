import { useMemo } from 'react';
import { useIntl } from 'react-intl';

import type { VehicleCardText, VehiclePriceDisplay } from '@/automotive';
import {
  isRepresentativePhoto,
  toDisplayPrice,
  vehicleTitle,
  type PriceState,
  type VehicleSummary,
} from '@/domain';

import { useCurrency } from '../locale';
import { vehicleMessages as m } from './messages';

/**
 * Builds the translated text and formatters a VehicleCard needs from the
 * message catalogues, the interface language and the selected currency.
 * Memoised per language and currency, so every card in a collection shares it.
 */
export function useVehicleCardText(): VehicleCardText {
  const intl = useIntl();
  const { currency, convertFromUsd } = useCurrency();

  return useMemo<VehicleCardText>(() => {
    const money = (amount: number) =>
      intl.formatNumber(amount, {
        style: 'currency',
        currency: currency.code,
        currencyDisplay: 'code',
        maximumFractionDigits: 0,
      });
    const names = (vehicle: VehicleSummary) => ({ title: vehicleTitle(vehicle), stockId: vehicle.stockId });

    const price = (state: PriceState): VehiclePriceDisplay => {
      const display = toDisplayPrice(state, convertFromUsd);
      switch (display.kind) {
        case 'amount':
          return { kind: 'amount', amount: money(display.amount) };
        case 'discounted':
          return {
            kind: 'discounted',
            amount: money(display.amount),
            previous: money(display.previous),
            previousLabel: intl.formatMessage(m.previousPrice),
            saving: intl.formatMessage(m.saving, { amount: money(display.saving) }),
          };
        case 'onRequest':
          return { kind: 'message', text: intl.formatMessage(m.priceOnRequest) };
        case 'unavailable':
          return { kind: 'message', text: intl.formatMessage(m.priceUnavailable) };
      }
    };

    return {
      stockIdLabel: intl.formatMessage(m.stockIdLabel),
      photoUnavailable: intl.formatMessage(m.photoUnavailable),
      representativePhoto: intl.formatMessage(m.representativePhoto),
      photoAlt: ({ make, model, colour, image }) =>
        intl.formatMessage(isRepresentativePhoto(image) ? m.photoAlt : m.actualPhotoAlt, {
          make,
          model,
          colour:
            colour === undefined
              ? intl.formatMessage(m.notStated)
              : intl.formatMessage(m.colourValue, { colour }),
        }),
      compare: intl.formatMessage(m.compare),
      notify: intl.formatMessage(m.notify),
      priceNote: intl.formatMessage(m.priceNote),
      specificationsLabel: intl.formatMessage(m.specificationsLabel),
      statusLabel: (status) => intl.formatMessage(m.status, { status }),
      price,
      specifications: (vehicle) => [
        {
          id: 'mileage',
          label: intl.formatMessage(m.mileageLabel),
          value: intl.formatNumber(vehicle.mileageKm, { style: 'unit', unit: 'kilometer' }),
        },
        {
          id: 'fuel',
          label: intl.formatMessage(m.fuelLabel),
          value: intl.formatMessage(m.fuelValue, { fuel: vehicle.fuel }),
        },
        {
          id: 'transmission',
          label: intl.formatMessage(m.transmissionLabel),
          value: intl.formatMessage(m.transmissionValue, { transmission: vehicle.transmission }),
        },
        ...(vehicle.engineCc === undefined
          ? []
          : [
              {
                id: 'engine',
                label: intl.formatMessage(m.engineLabel),
                value: intl.formatMessage(m.engineValue, { engineCc: vehicle.engineCc }),
              },
            ]),
      ],
      saveName: (vehicle) => intl.formatMessage(m.saveName, names(vehicle)),
      compareName: (vehicle) => intl.formatMessage(m.compareName, names(vehicle)),
      notifyName: (vehicle) => intl.formatMessage(m.notifyName, names(vehicle)),
      detailsName: (vehicle) => intl.formatMessage(m.detailsName, names(vehicle)),
    };
  }, [intl, currency.code, convertFromUsd]);
}
