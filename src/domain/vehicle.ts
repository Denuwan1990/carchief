import type { PriceState } from './price';
import type { StockId } from './stockId';

export type Availability = 'inStock' | 'reserved' | 'unavailable';
export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'pluginHybrid' | 'electric';
export type Transmission = 'automatic' | 'manual' | 'cvt';
export type BodyType = 'hatchback' | 'sedan' | 'suv' | 'mpv' | 'pickup' | 'van' | 'wagon' | 'coupe';
export type VehicleColour =
  'white' | 'pearlWhite' | 'black' | 'silver' | 'grey' | 'blue' | 'red' | 'green' | 'beige';
/** Side of the steering wheel. Many destinations accept only one. */
export type Steering = 'right' | 'left';

/** Status shown on a card, derived from availability, price and arrival. */
export type VehicleStatus = 'unavailable' | 'reserved' | 'priceReduced' | 'newArrival' | 'inStock';

/**
 * A photograph for a listing: of the vehicle itself, or of the same model. The
 * text alternative is built from the record in the visitor's language, and
 * says which one it is.
 * Every demonstration image refers to an entry in the asset licence register.
 */
export interface VehicleImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly srcSet?: string | undefined;
  /** Smaller formats of the same picture, for example AVIF. */
  readonly sources?: readonly { readonly type: string; readonly srcSet: string }[] | undefined;
  /** True for a photograph of the listed vehicle. False or absent: it shows the same model, and the page says so. */
  readonly isActualVehicle?: boolean | undefined;
  /** Entry in the asset licence register, when the photograph needs a credit. */
  readonly licenceId?: string | undefined;
}

/** True when a photograph must be disclosed as not showing the listed vehicle. In doubt it is. */
export function isRepresentativePhoto(image: VehicleImage | undefined): image is VehicleImage {
  return image !== undefined && image.isActualVehicle !== true;
}

/** The vehicle data a card, list or comparison needs. */
export interface VehicleSummary {
  readonly stockId: StockId;
  readonly make: string;
  readonly model: string;
  /** Grade or trim, for example "TX" or "e:HEV Z". */
  readonly variant?: string | undefined;
  readonly year: number;
  readonly bodyType: BodyType;
  readonly fuel: FuelType;
  readonly transmission: Transmission;
  readonly mileageKm: number;
  readonly engineCc?: number | undefined;
  readonly price: PriceState;
  readonly availability: Availability;
  readonly isNewArrival: boolean;
  /** ISO country code where the vehicle is held before shipping. */
  readonly stockLocationCountryCode: string;
  /** ISO country code of the market the vehicle was bought in (it can differ from where it is held). */
  readonly sourceCountryCode?: string | undefined;
  /** Optional: a record without it is excluded once a colour filter is set, and shows "Not stated". */
  readonly colour?: VehicleColour | undefined;
  readonly steering?: Steering | undefined;
  /** Missing photography is a real state: the interface shows a labelled fallback. */
  readonly image?: VehicleImage | undefined;
}

/** Display name. Several vehicles can share it; identity always comes from the stock ID. */
export function vehicleTitle(vehicle: Pick<VehicleSummary, 'year' | 'make' | 'model' | 'variant'>): string {
  return [String(vehicle.year), vehicle.make, vehicle.model, vehicle.variant]
    .filter((part) => part !== undefined && part !== '')
    .join(' ');
}

/** Precedence: unavailable, reserved, price reduced, new arrival, in stock. */
export function deriveVehicleStatus(vehicle: VehicleSummary): VehicleStatus {
  if (vehicle.availability === 'unavailable') return 'unavailable';
  if (vehicle.availability === 'reserved') return 'reserved';
  if (vehicle.price.kind === 'discounted') return 'priceReduced';
  if (vehicle.isNewArrival) return 'newArrival';
  return 'inStock';
}

/** Stock IDs that occur more than once (each reported once). Fixtures and adapters must return none. */
export function findDuplicateStockIds(vehicles: readonly Pick<VehicleSummary, 'stockId'>[]): StockId[] {
  const seen = new Set<StockId>();
  const duplicates = new Set<StockId>();
  for (const { stockId } of vehicles) {
    if (seen.has(stockId)) duplicates.add(stockId);
    seen.add(stockId);
  }
  return [...duplicates];
}

/**
 * The newest year a buyer can ask for: next year, because a new model year
 * goes on sale before its calendar year starts.
 */
export function latestVehicleYear(today: Date): number {
  return today.getFullYear() + 1;
}
