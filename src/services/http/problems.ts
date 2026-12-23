/**
 * The problem types of the API contract (docs/api/openapi.yaml), each with the
 * one status it belongs to. A type with another status is not trusted: an
 * address or gateway that is set up wrongly must never read as "this vehicle
 * is not listed" or "this request was not stored".
 */
export const problemStatuses = {
  '/problems/invalid-query': 400,
  '/problems/malformed-request': 400,
  '/problems/forbidden': 403,
  '/problems/vehicle-not-found': 404,
  '/problems/route-not-found': 404,
  '/problems/method-not-allowed': 405,
  '/problems/vehicle-not-available': 409,
  '/problems/request-in-progress': 409,
  '/problems/content-too-large': 413,
  '/problems/unsupported-media-type': 415,
  '/problems/invalid-fields': 422,
  '/problems/idempotency-key-reused': 422,
  '/problems/rate-limited': 429,
  '/problems/internal-error': 500,
  '/problems/unavailable': 503,
} as const;

export type ProblemType = keyof typeof problemStatuses;

export const isProblemType = (value: unknown): value is ProblemType =>
  typeof value === 'string' && Object.hasOwn(problemStatuses, value);
