import { defineMessages, type NoMessageValues } from 'react-intl';

import type { FuelType, Steering, Transmission, VehicleColour, VehicleStatus } from '@/domain';

type None = NoMessageValues;

/** Messages for vehicle cards and collections. Translations live in src/i18n/messages. */
export const vehicleMessages = defineMessages<{
  stockIdLabel: None;
  photoUnavailable: None;
  representativePhoto: None;
  photoAlt: { make: string; model: string; colour: string };
  actualPhotoAlt: { make: string; model: string; colour: string };
  photoNote: None;
  photoCredits: None;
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
  colourLabel: None;
  colourValue: { colour: VehicleColour };
  steeringLabel: None;
  steeringValue: { steering: Steering };
  sourceCountryLabel: None;
  stockLocationLabel: None;
  bodyTypeLabel: None;
  yearLabel: None;
  notStated: None;
  saveName: { title: string; stockId: string };
  compareName: { title: string; stockId: string };
  notifyName: { title: string; stockId: string };
  detailsName: { title: string; stockId: string };
  bodyTypeValue: { bodyType: string };
  previewClose: None;
  previewQuote: None;
  previewQuoteName: { title: string; stockId: string };
  previewNotQuotable: { availability: string };
  findSimilar: None;
  findSimilarName: { title: string; stockId: string };
  generalQuote: None;
  compareLimit: { limit: number };
  loading: None;
}>({
  stockIdLabel: { id: 'vehicle.stockIdLabel', defaultMessage: 'Stock ID' },
  photoUnavailable: { id: 'vehicle.photoUnavailable', defaultMessage: 'Photo not available' },
  representativePhoto: { id: 'vehicle.representativePhoto', defaultMessage: 'Representative photo' },
  photoAlt: {
    id: 'vehicle.photoAlt',
    defaultMessage: '{make} {model} ({colour}), front three-quarter view. Representative photo.',
  },
  actualPhotoAlt: {
    id: 'vehicle.actualPhotoAlt',
    defaultMessage: '{make} {model} ({colour}), photo of this vehicle',
  },
  photoNote: {
    id: 'vehicle.photoNote',
    defaultMessage: 'The photo shows the same model, not this vehicle. Grade and equipment may differ.',
  },
  photoCredits: { id: 'vehicle.photoCredits', defaultMessage: 'Photo credits' },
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
  colourLabel: { id: 'vehicle.spec.colour', defaultMessage: 'Colour' },
  colourValue: {
    id: 'vehicle.spec.colourValue',
    defaultMessage:
      '{colour, select, white {White} pearlWhite {Pearl white} black {Black} silver {Silver} grey {Grey} blue {Blue} red {Red} green {Green} other {Beige}}',
  },
  steeringLabel: { id: 'vehicle.spec.steering', defaultMessage: 'Steering' },
  steeringValue: {
    id: 'vehicle.spec.steeringValue',
    defaultMessage: '{steering, select, left {Left-hand drive} other {Right-hand drive}}',
  },
  sourceCountryLabel: { id: 'vehicle.spec.sourceCountry', defaultMessage: 'Source country' },
  stockLocationLabel: { id: 'vehicle.spec.stockLocation', defaultMessage: 'Stock location' },
  bodyTypeLabel: { id: 'vehicle.spec.bodyType', defaultMessage: 'Body type' },
  yearLabel: { id: 'vehicle.spec.year', defaultMessage: 'Year' },
  notStated: { id: 'vehicle.spec.notStated', defaultMessage: 'Not stated' },
  saveName: { id: 'vehicle.saveName', defaultMessage: 'Save {title}, {stockId}' },
  compareName: { id: 'vehicle.compareName', defaultMessage: 'Compare {title}, {stockId}' },
  notifyName: { id: 'vehicle.notifyName', defaultMessage: 'Notify me about {title}, {stockId}' },
  detailsName: { id: 'vehicle.detailsName', defaultMessage: '{title}, {stockId}, view details' },
  bodyTypeValue: {
    id: 'vehicle.spec.bodyTypeValue',
    defaultMessage:
      '{bodyType, select, hatchback {Hatchback} sedan {Sedan} wagon {Wagon} suv {SUV} mpv {MPV} van {Van} pickup {Pickup} coupe {Coupe} other {Other}}',
  },
  previewClose: { id: 'vehicle.preview.close', defaultMessage: 'Close' },
  previewQuote: { id: 'vehicle.preview.quote', defaultMessage: 'Request a quote' },
  previewQuoteName: {
    id: 'vehicle.preview.quoteName',
    defaultMessage: 'Request a quote for {title}, {stockId}',
  },
  previewNotQuotable: {
    id: 'vehicle.preview.notQuotable',
    defaultMessage:
      '{availability, select, reserved {This vehicle is reserved, so it cannot be quoted.} other {This vehicle is no longer available, so it cannot be quoted.}} We can look for a similar car or prepare a general quote.',
  },
  findSimilar: { id: 'vehicle.preview.findSimilar', defaultMessage: 'Find a similar car' },
  findSimilarName: {
    id: 'vehicle.preview.findSimilarName',
    defaultMessage: 'Find a similar car to {title}, {stockId}',
  },
  generalQuote: { id: 'vehicle.preview.generalQuote', defaultMessage: 'Request a general quote' },
  compareLimit: {
    id: 'vehicle.compareLimit',
    defaultMessage:
      'Comparison is full ({limit, number} of {limit, number}). Remove a vehicle to add another.',
  },
  loading: { id: 'vehicle.loading', defaultMessage: 'Loading vehicles' },
});
