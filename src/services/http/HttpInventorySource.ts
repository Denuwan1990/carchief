import type { StockId, VehicleSummary } from '@/domain';

import {
  InventoryError,
  type CollectionName,
  type InventoryQuery,
  type InventorySource,
  type SearchResult,
  type VehicleBatch,
} from '../InventorySource';
import { decodeBatch, decodeCollection, decodeSearchResult, decodeVehicle } from './decoders';
import { HttpError, type HttpClient } from './httpClient';

/** The most vehicles the contract gives on one page, and the most IDs it takes in one request. */
const maxPageSize = 48;
const maxBatchSize = 50;

const unavailable = () => new InventoryError('unavailable', 'Vehicle data is temporarily unavailable.');

/** The error the interface can explain. A cancelled request stays an AbortError. */
export function toInventoryError(error: unknown): unknown {
  if (!(error instanceof HttpError)) return error;
  return error.problemType === '/problems/invalid-query'
    ? new InventoryError('invalidQuery', 'The service refused the search.')
    : unavailable();
}

function toSearchParameters(query: InventoryQuery): URLSearchParams {
  const parameters = new URLSearchParams();
  const add = (name: string, value: string | number | null | undefined) => {
    if (value !== undefined && value !== null && value !== '') parameters.append(name, String(value));
  };
  const addEach = (name: string, values: readonly string[] = []) => {
    for (const value of values) add(name, value);
  };
  add('q', query.keyword?.trim());
  add('make', query.make);
  add('model', query.model);
  add('bodyType', query.bodyType);
  add('yearFrom', query.year?.from);
  add('yearTo', query.year?.to);
  add('priceMinUsd', query.priceUsd?.from);
  add('priceMaxUsd', query.priceUsd?.to);
  add('mileageMaxKm', query.mileageMaxKm);
  addEach('fuel', query.fuels);
  addEach('transmission', query.transmissions);
  addEach('colour', query.colours);
  addEach('steering', query.steerings);
  addEach('sourceCountry', query.sourceCountries);
  addEach('stockLocation', query.stockLocations);
  add('discount', query.discount);
  add('sort', query.sort);
  add('page', query.page);
  add('pageSize', query.pageSize ?? maxPageSize);
  return parameters;
}

/** InventorySource over the API contract (docs/api/openapi.yaml). */
export class HttpInventorySource implements InventorySource {
  private readonly client: HttpClient;

  constructor(client: HttpClient) {
    this.client = client;
  }

  async search(query: InventoryQuery, signal?: AbortSignal): Promise<SearchResult> {
    try {
      return await this.client.get(
        `/vehicles?${toSearchParameters(query).toString()}`,
        decodeSearchResult,
        signal,
      );
    } catch (error) {
      throw toInventoryError(error);
    }
  }

  async getByStockId(stockId: StockId, signal?: AbortSignal): Promise<VehicleSummary | null> {
    let vehicle: VehicleSummary;
    try {
      vehicle = await this.client.get(`/vehicles/${encodeURIComponent(stockId)}`, decodeVehicle, signal);
    } catch (error) {
      // Only this answer means "not listed". Any other 404 is a wrong address or gateway.
      if (error instanceof HttpError && error.problemType === '/problems/vehicle-not-found') return null;
      throw toInventoryError(error);
    }
    if (vehicle.stockId !== stockId) throw unavailable();
    return vehicle;
  }

  async getByStockIds(stockIds: readonly StockId[], signal?: AbortSignal): Promise<VehicleBatch> {
    const asked = [...new Set(stockIds)];
    const batches = Array.from({ length: Math.ceil(asked.length / maxBatchSize) }, (_, index) =>
      asked.slice(index * maxBatchSize, (index + 1) * maxBatchSize),
    );
    const found = new Map<StockId, VehicleSummary>();
    const notListed = new Set<StockId>();
    await Promise.all(
      batches.map(async (ids) => {
        const query = new URLSearchParams(ids.map((id) => ['ids', id])).toString();
        try {
          const batch = await this.client.get(`/vehicles/batch?${query}`, decodeBatch, signal);
          for (const vehicle of batch.vehicles) found.set(vehicle.stockId, vehicle);
          for (const id of batch.missing) notListed.add(id);
        } catch (error) {
          // The IDs of a failed request are in neither list, so they are reported as failed below.
          if (!(error instanceof HttpError)) throw error;
        }
      }),
    );
    const vehicles = asked.flatMap((id) => found.get(id) ?? []);
    const missing = asked.filter((id) => !found.has(id) && notListed.has(id));
    const failed = asked.filter((id) => !found.has(id) && !notListed.has(id));
    if (failed.length > 0 && failed.length === asked.length) throw unavailable();
    return Object.freeze({
      vehicles: Object.freeze(vehicles),
      missing: Object.freeze(missing),
      failed: Object.freeze(failed),
    });
  }

  async listCollection(name: CollectionName, signal?: AbortSignal): Promise<readonly VehicleSummary[]> {
    try {
      return await this.client.get(`/collections/${name}`, decodeCollection, signal);
    } catch (error) {
      throw toInventoryError(error);
    }
  }
}
