import { abortError } from '../simulation';
import { isProblemType, problemStatuses, type ProblemType } from './problems';

/**
 * Why a request gave no usable answer:
 * - `timeout`, `network`: nothing arrived, or not all of it;
 * - `invalidResponse`: something arrived that is not what the contract describes;
 * - `problem`: the service refused, with a problem document (RFC 9457).
 */
export type HttpFailure = 'timeout' | 'network' | 'invalidResponse' | 'problem';

/**
 * Only the adapters see this error; they turn it into a domain error. It holds
 * no text of the server and no part of the request, so nothing private can
 * reach a log or a page through it.
 */
export class HttpError extends Error {
  override readonly name = 'HttpError';
  readonly kind: HttpFailure;
  /** Null when no answer arrived. */
  readonly status: number | null;
  /** Null when there is none, it is not in the contract, or it does not belong to the status. */
  readonly problemType: ProblemType | null;
  /** The refused fields, as JSON Pointers. */
  readonly pointers: readonly string[];

  constructor(
    kind: HttpFailure,
    status: number | null = null,
    problemType: ProblemType | null = null,
    pointers: readonly string[] = [],
  ) {
    super(`The service gave no usable answer (${kind}${status === null ? '' : `, status ${status}`}).`);
    this.kind = kind;
    this.status = status;
    this.problemType = problemType;
    this.pointers = pointers;
  }
}

/** Turns the parsed JSON of an answer into a domain value, or throws. */
export type Decode<T> = (value: unknown) => T;

export interface HttpClient {
  readonly get: <T>(path: string, decode: Decode<T>, signal?: AbortSignal) => Promise<T>;
  readonly post: <T>(
    path: string,
    body: unknown,
    decode: Decode<T>,
    idempotencyKey: string,
    signal?: AbortSignal,
  ) => Promise<T>;
}

export interface HttpClientOptions {
  /** Same origin by default, so no CORS and no wider content policy is needed. */
  readonly basePath?: string | undefined;
  readonly readTimeoutMs?: number | undefined;
  /** Longer than for a read: giving up on a submission leaves the visitor unsure. */
  readonly submitTimeoutMs?: number | undefined;
}

const mediaType = (response: Response) =>
  (response.headers.get('Content-Type') ?? '').split(';')[0]?.trim().toLowerCase();

function parse(text: string, status: number): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // The original error quotes the text, so it is not passed on.
    throw new HttpError('invalidResponse', status);
  }
}

function problemFrom(response: Response, text: string): HttpError {
  const { status } = response;
  if (mediaType(response) !== 'application/problem+json') return new HttpError('invalidResponse', status);
  const body = parse(text, status);
  if (typeof body !== 'object' || body === null || !('type' in body) || typeof body.type !== 'string')
    return new HttpError('invalidResponse', status);
  const type = isProblemType(body.type) && problemStatuses[body.type] === status ? body.type : null;
  const errors: unknown[] = 'errors' in body && Array.isArray(body.errors) ? body.errors : [];
  const pointers = errors.flatMap((error) =>
    typeof error === 'object' && error !== null && 'pointer' in error && typeof error.pointer === 'string'
      ? [error.pointer]
      : [],
  );
  return new HttpError('problem', status, type, pointers);
}

function decodeAnswer<T>(response: Response, text: string, decode: Decode<T>): T {
  if (!response.ok) throw problemFrom(response, text);
  if (mediaType(response) !== 'application/json') throw new HttpError('invalidResponse', response.status);
  const value = parse(text, response.status);
  try {
    return decode(value);
  } catch {
    throw new HttpError('invalidResponse', response.status);
  }
}

/**
 * The one place that uses the network. It sends no cookies, follows no
 * redirect, never tries again by itself, and ends every request at a time
 * limit that covers the whole answer. A cancelled request rejects with an
 * AbortError, every other failure with an HttpError.
 */
export function createHttpClient({
  basePath = '/api/v1',
  readTimeoutMs = 10_000,
  submitTimeoutMs = 20_000,
}: HttpClientOptions = {}): HttpClient {
  async function send<T>(
    path: string,
    init: RequestInit,
    timeoutMs: number,
    decode: Decode<T>,
    signal: AbortSignal | undefined,
  ): Promise<T> {
    if (signal?.aborted) throw abortError(signal);
    // One controller for both reasons to stop. AbortSignal.any would be shorter, but Safari has it only since 17.4.
    const controller = new AbortController();
    const time = { isUp: false };
    const stop = () => {
      controller.abort();
    };
    const timer = setTimeout(() => {
      time.isUp = true;
      stop();
    }, timeoutMs);
    signal?.addEventListener('abort', stop, { once: true });
    let response: Response;
    let text: string;
    try {
      response = await fetch(`${basePath}${path}`, {
        ...init,
        credentials: 'omit',
        redirect: 'error',
        signal: controller.signal,
      });
      text = await response.text();
    } catch {
      if (signal?.aborted) throw abortError(signal);
      throw new HttpError(time.isUp ? 'timeout' : 'network');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', stop);
    }
    return decodeAnswer(response, text, decode);
  }

  const accept = 'application/json, application/problem+json';
  return {
    get: (path, decode, signal) => send(path, { headers: { Accept: accept } }, readTimeoutMs, decode, signal),
    post: (path, body, decode, idempotencyKey, signal) =>
      send(
        path,
        {
          method: 'POST',
          headers: {
            Accept: accept,
            'Content-Type': 'application/json',
            'Idempotency-Key': idempotencyKey,
          },
          body: JSON.stringify(body),
        },
        submitTimeoutMs,
        decode,
        signal,
      ),
  };
}
