import type { ReferenceData, ReferenceDataSource } from '../ReferenceData';
import { decodeReferenceData } from './decoders';
import type { HttpClient } from './httpClient';
import { toInventoryError } from './HttpInventorySource';

/** Reference data over the API contract. It says itself whether requests reach a test system or CarChief. */
export class HttpReferenceDataSource implements ReferenceDataSource {
  private readonly client: HttpClient;

  constructor(client: HttpClient) {
    this.client = client;
  }

  async load(signal?: AbortSignal): Promise<ReferenceData> {
    try {
      return await this.client.get('/reference-data', decodeReferenceData, signal);
    } catch (error) {
      throw toInventoryError(error);
    }
  }
}
