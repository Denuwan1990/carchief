import { validatePrice, type PriceState } from './price';
import type { FuelType, Steering, Transmission, VehicleColour } from './vehicle';

/** Display order of the secondary filter options. Values never change with the language. */
export const fuelOrder: readonly FuelType[] = ['petrol', 'diesel', 'hybrid', 'pluginHybrid', 'electric'];
export const transmissionOrder: readonly Transmission[] = ['automatic', 'cvt', 'manual'];
export const colourOrder: readonly VehicleColour[] = [
  'white',
  'pearlWhite',
  'black',
  'silver',
  'grey',
  'blue',
  'red',
  'green',
  'beige',
];
export const steeringOrder: readonly Steering[] = ['right', 'left'];

/** "Up to" mileage limits offered by the search, in kilometres. */
export const mileageStepsKm = [10000, 20000, 50000, 100000] as const;
export type MileageStepKm = (typeof mileageStepsKm)[number];

/** `any` is any reduced price; the others are percentage bands of the reduction. */
export type DiscountBand = 'any' | 'upTo5' | 'fiveTo10' | 'over10';
export const discountBands: readonly DiscountBand[] = ['any', 'upTo5', 'fiveTo10', 'over10'];

/** The reduction as a percentage of the previous price (one decimal place), or null when not reduced. */
export function discountPercent(price: PriceState): number | null {
  if (price.kind !== 'discounted' || validatePrice(price).length > 0) return null;
  const percent = ((price.previousUsd - price.amountUsd) / price.previousUsd) * 100;
  return Math.round(percent * 10) / 10;
}

/** Whether a price falls in a discount band. A price that is not reduced never matches. */
export function matchesDiscount(price: PriceState, band: DiscountBand): boolean {
  const percent = discountPercent(price);
  if (percent === null) return false;
  switch (band) {
    case 'any':
      return true;
    case 'upTo5':
      return percent <= 5;
    case 'fiveTo10':
      return percent > 5 && percent <= 10;
    case 'over10':
      return percent > 10;
  }
}
