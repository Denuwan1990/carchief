import { problemStatuses, type ProblemType } from '../../src/services/http/problems';

export type FieldCode =
  'required' | 'too_long' | 'invalid_format' | 'out_of_range' | 'inverted_range' | 'not_allowed';

export interface FieldProblem {
  /** A JSON Pointer to a body field, or `?name` for a query parameter. */
  readonly pointer: string;
  readonly code: FieldCode;
}

/** For developers, never shown to a buyer. No title repeats anything of the request. */
const titles: Record<ProblemType, string> = {
  '/problems/invalid-query': 'Invalid query',
  '/problems/malformed-request': 'The body is not valid JSON, or the Idempotency-Key is not a UUID',
  '/problems/forbidden': 'The request is refused',
  '/problems/vehicle-not-found': 'No vehicle with this stock ID',
  '/problems/route-not-found': 'No such path',
  '/problems/method-not-allowed': 'Use a method from the Allow header',
  '/problems/vehicle-not-available': 'The vehicle can no longer be quoted',
  '/problems/request-in-progress': 'The first request with this key is still being handled',
  '/problems/content-too-large': 'The body is too large',
  '/problems/unsupported-media-type': 'Send application/json',
  '/problems/invalid-fields': 'Some fields are not valid',
  '/problems/idempotency-key-reused': 'This key was used with another body',
  '/problems/rate-limited': 'Too many requests',
  '/problems/internal-error': 'Unexpected error',
  '/problems/unavailable': 'Service temporarily unavailable',
};

const maxErrors = 20;

/** Thrown anywhere in the mock to refuse a request. The server turns it into a problem document (RFC 9457). */
export class Refusal extends Error {
  readonly type: ProblemType;
  readonly status: number;
  readonly errors: readonly FieldProblem[];
  readonly headers: Readonly<Record<string, string>>;

  constructor(
    type: ProblemType,
    errors: readonly FieldProblem[] = [],
    headers: Readonly<Record<string, string>> = {},
  ) {
    super(titles[type]);
    this.type = type;
    this.status = problemStatuses[type];
    this.errors = errors.slice(0, maxErrors);
    this.headers = headers;
  }

  body(requestId?: string) {
    return {
      type: this.type,
      title: this.message,
      status: this.status,
      ...(requestId === undefined ? {} : { requestId }),
      ...(this.errors.length === 0 ? {} : { errors: this.errors }),
    };
  }
}
