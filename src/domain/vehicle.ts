import type { PriceState } from './price';
import type { StockId } from './stockId';

export type Availability = 'inStock' | 'reserved' | 'unavailable';
export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'pluginHybrid' | 'electric';
export type Transmission = 'automatic' | 'manual' | 'cvt';
export type BodyType = 'hatchback' | 'sedan' | 'suv' | 'mpv' | 'pickup' | 'van' | 'wagon' | 'coupe';

/** Status shown on a card, derived from availability, price and arrival. */
export type VehicleStatus = 'unavailable' | 'reserved' | 'priceReduced' | 'newArrival' | 'inStock';

/** A licensed vehicle photograph. Every image refers to a row in the asset licence register. */
export interface VehicleImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly srcSet?: string | undefined;
  /** Describes the photographed vehicle, for example "Silver 2021 Toyota Sienta, front three-quarter view". */
  readonly alt: string;
  readonly licenceId: string;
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
