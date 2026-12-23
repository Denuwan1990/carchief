import { createIdempotencyKey } from '../idempotencyKey';
import {
  RequestError,
  type RequestConfirmation,
  type RequestField,
  type RequestService,
} from '../requestService';
import { decodeConfirmation } from './decoders';
import { HttpError, type HttpClient } from './httpClient';
import type { ProblemType } from './problems';

/** The fields of the forms, by the place of the value in the body. */
const fieldAt: Readonly<Record<string, RequestField>> = {
  '#/contact/name': 'name',
  '#/contact/email': 'email',
  '#/contact/contactCountryCode': 'contactCountry',
  '#/contact/phone': 'phone',
  '#/contact/replyBy': 'replyBy',
  '#/destination/countryCode': 'country',
  '#/destination/portId': 'port',
  '#/message': 'message',
  '#/wishes/make': 'make',
  '#/wishes/model': 'model',
  '#/wishes/yearFrom': 'year',
  '#/wishes/yearTo': 'year',
  '#/wishes/budgetMinUsd': 'budget',
  '#/wishes/budgetMaxUsd': 'budget',
};

/** The body or the key was refused as a whole, so there is no field to show. */
const refusedAsAWhole: readonly (ProblemType | null)[] = [
  '/problems/malformed-request',
  '/problems/idempotency-key-reused',
  '/problems/content-too-large',
  '/problems/unsupported-media-type',
];

/** Only an answer that surely means "not stored" is a clear failure. Everything else may have arrived. */
function toRequestError(error: unknown): unknown {
  if (!(error instanceof HttpError)) return error;
  const { problemType, status, pointers } = error;
  if (status === 429) return new RequestError('rateLimited', 'Too many requests were sent.');
  if (problemType === '/problems/unavailable')
    return new RequestError('unavailable', 'The service takes no requests now.');
  if (problemType === '/problems/vehicle-not-available')
    return new RequestError('vehicleNotAvailable', 'The vehicle can no longer be quoted.');
  if (problemType === '/problems/invalid-fields') {
    const fields = new Set(pointers.map((pointer) => fieldAt[pointer] ?? 'other'));
    return new RequestError('invalidRequest', 'The service refused some fields.', [...fields]);
  }
  if (refusedAsAWhole.includes(problemType))
    return new RequestError('invalidRequest', 'The service refused the request.');
  return new RequestError('unconfirmed', 'There was no usable answer.');
}

/** A service of requests over the API contract. It never repeats a request by itself. */
export class HttpRequestService<T> implements RequestService<T> {
  private readonly client: HttpClient;
  private readonly path: string;
  private readonly toBody: (request: T) => unknown;

  constructor(client: HttpClient, path: string, toBody: (request: T) => unknown) {
    this.client = client;
    this.path = path;
    this.toBody = toBody;
  }

  async submit(
    request: T,
    signal?: AbortSignal,
    idempotencyKey: string = createIdempotencyKey(),
  ): Promise<RequestConfirmation> {
    try {
      return await this.client.post(
        this.path,
        this.toBody(request),
        decodeConfirmation,
        idempotencyKey,
        signal,
      );
    } catch (error) {
      throw toRequestError(error);
    }
  }
}
