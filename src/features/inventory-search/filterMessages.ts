import { defineMessages, type NoMessageValues } from 'react-intl';

import type { DiscountBand } from '@/domain';

type None = NoMessageValues;

/** Messages for More filters and its chips. Vehicle attribute values come from the vehicle messages. */
export const filterMessages = defineMessages<{
  fuel: None;
  transmission: None;
  colour: None;
  steering: None;
  sourceCountry: None;
  stockLocation: None;
  mileage: None;
  anyMileage: None;
  mileageUpTo: { km: number };
  discount: None;
  anyDiscount: None;
  discountBand: { band: DiscountBand };
  clearFilters: None;
  show: { count: number };
  counting: None;
  matches: { count: number };
  description: None;
  chipFuel: { value: string };
  chipTransmission: { value: string };
  chipColour: { value: string };
  chipSourceCountry: { value: string };
  chipStockLocation: { value: string };
}>({
  fuel: { id: 'filters.fuel', defaultMessage: 'Fuel' },
  transmission: { id: 'filters.transmission', defaultMessage: 'Transmission' },
  colour: { id: 'filters.colour', defaultMessage: 'Colour' },
  steering: { id: 'filters.steering', defaultMessage: 'Steering' },
  sourceCountry: { id: 'filters.sourceCountry', defaultMessage: 'Source country' },
  stockLocation: { id: 'filters.stockLocation', defaultMessage: 'Stock location' },
  mileage: { id: 'filters.mileage', defaultMessage: 'Maximum mileage' },
  anyMileage: { id: 'filters.anyMileage', defaultMessage: 'Any mileage' },
  mileageUpTo: { id: 'filters.mileageUpTo', defaultMessage: 'Up to {km, number} km' },
  discount: { id: 'filters.discount', defaultMessage: 'Discount' },
  anyDiscount: { id: 'filters.anyDiscount', defaultMessage: 'Any price' },
  discountBand: {
    id: 'filters.discountBand',
    defaultMessage:
      '{band, select, upTo5 {Reduced by up to 5%} fiveTo10 {Reduced by 5 to 10%} over10 {Reduced by more than 10%} other {Any reduced price}}',
  },
  clearFilters: { id: 'filters.clear', defaultMessage: 'Clear filters' },
  show: {
    id: 'filters.show',
    defaultMessage: '{count, plural, =0 {Show results} one {Show # vehicle} other {Show # vehicles}}',
  },
  counting: { id: 'filters.counting', defaultMessage: 'Show vehicles' },
  matches: {
    id: 'filters.matches',
    defaultMessage:
      '{count, plural, =0 {No vehicles match these filters} one {# vehicle matches these filters} other {# vehicles match these filters}}',
  },
  description: {
    id: 'filters.description',
    defaultMessage: 'Changes apply when you select Show vehicles. Cancel keeps your current search.',
  },
  chipFuel: { id: 'filters.chipFuel', defaultMessage: 'Fuel: {value}' },
  chipTransmission: { id: 'filters.chipTransmission', defaultMessage: 'Transmission: {value}' },
  chipColour: { id: 'filters.chipColour', defaultMessage: 'Colour: {value}' },
  chipSourceCountry: { id: 'filters.chipSourceCountry', defaultMessage: 'Sourced from {value}' },
  chipStockLocation: { id: 'filters.chipStockLocation', defaultMessage: 'Held in {value}' },
});
