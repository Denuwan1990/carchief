import { defineMessages, type NoMessageValues } from 'react-intl';

import type { FuelType, Transmission, VehicleStatus } from '@/domain';

type None = NoMessageValues;

/** Messages for vehicle cards and collections. Translations live in src/i18n/messages. */
export const vehicleMessages = defineMessages<{
  stockIdLabel: None;
  photoUnavailable: None;
  compare: None;
  notify: None;
  priceNote: None;
  specificationsLabel: None;
  status: { status: VehicleStatus };
  priceOnRequest: None;
  priceUnavailable: None;
  previousPrice: None;
  saving: { amount: string };
  mileageLabel: None;
  fuelLabel: None;
  fuelValue: { fuel: FuelType };
  transmissionLabel: None;
  transmissionValue: { transmission: Transmission };
  engineLabel: None;
  engineValue: { engineCc: number };
  saveName: { title: string; stockId: string };
  compareName: { title: string; stockId: string };
  notifyName: { title: string; stockId: string };
  compareLimit: { limit: number };
  loading: None;
}>({
  stockIdLabel: { id: 'vehicle.stockIdLabel', defaultMessage: 'Stock ID' },
  photoUnavailable: { id: 'vehicle.photoUnavailable', defaultMessage: 'Photo not available' },
  compare: { id: 'vehicle.compare', defaultMessage: 'Compare' },
  notify: { id: 'vehicle.notify', defaultMessage: 'Notify me' },
  priceNote: { id: 'vehicle.priceNote', defaultMessage: 'Demonstration price' },
  specificationsLabel: { id: 'vehicle.specificationsLabel', defaultMessage: 'Key specifications' },
  status: {
    id: 'vehicle.status',
    defaultMessage:
      '{status, select, inStock {In stock} newArrival {New arrival} priceReduced {Price reduced} reserved {Reserved} other {No longer available}}',
  },
  priceOnRequest: { id: 'vehicle.priceOnRequest', defaultMessage: 'Price on request' },
  priceUnavailable: { id: 'vehicle.priceUnavailable', defaultMessage: 'Price not available' },
  previousPrice: { id: 'vehicle.previousPrice', defaultMessage: 'Previous price' },
  saving: { id: 'vehicle.saving', defaultMessage: 'Save {amount}' },
  mileageLabel: { id: 'vehicle.spec.mileage', defaultMessage: 'Mileage' },
  fuelLabel: { id: 'vehicle.spec.fuel', defaultMessage: 'Fuel' },
  fuelValue: {
    id: 'vehicle.spec.fuelValue',
    defaultMessage:
      '{fuel, select, petrol {Petrol} diesel {Diesel} hybrid {Hybrid} pluginHybrid {Plug-in hybrid} other {Electric}}',
  },
  transmissionLabel: { id: 'vehicle.spec.transmission', defaultMessage: 'Transmission' },
  transmissionValue: {
    id: 'vehicle.spec.transmissionValue',
    defaultMessage: '{transmission, select, automatic {Automatic} manual {Manual} other {CVT}}',
  },
  engineLabel: { id: 'vehicle.spec.engine', defaultMessage: 'Engine' },
  engineValue: { id: 'vehicle.spec.engineValue', defaultMessage: '{engineCc, number} cc' },
  saveName: { id: 'vehicle.saveName', defaultMessage: 'Save {title}, {stockId}' },
  compareName: { id: 'vehicle.compareName', defaultMessage: 'Compare {title}, {stockId}' },
  notifyName: { id: 'vehicle.notifyName', defaultMessage: 'Notify me about {title}, {stockId}' },
  compareLimit: {
    id: 'vehicle.compareLimit',
    defaultMessage:
      'You can compare up to {limit, plural, one {# vehicle} other {# vehicles}}. Remove one to add another.',
  },
  loading: { id: 'vehicle.loading', defaultMessage: 'Loading vehicles' },
});
