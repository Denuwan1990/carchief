/**
 * Deterministic latency and failure for local adapters. Switched on only by
 * stories, tests and development fixtures; the defaults (no latency, no
 * failure) are what the application uses unless it opts in.
 */
export interface SimulationOptions {
  /** Delay before every response, in milliseconds. */
  readonly latencyMs?: number | undefined;
  /** Number of calls that fail before calls succeed. `Infinity` fails every call. */
  readonly failures?: number | undefined;
  /** Limit failures to these operation names. All operations when omitted. */
  readonly failOperations?: readonly string[] | undefined;
}

/** The signal's reason when it is an Error (the default AbortError), otherwise a new AbortError. */
export function abortError(signal: AbortSignal): Error {
  return signal.reason instanceof Error
    ? signal.reason
    : new DOMException('The request was cancelled.', 'AbortError');
}

/** Resolves after `ms`, or rejects with an AbortError as soon as the signal aborts. */
export function wait(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(abortError(signal));
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      if (signal) reject(abortError(signal));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export class Simulation {
  private remainingFailures: number;
  private readonly latencyMs: number;
  private readonly failOperations: readonly string[] | undefined;

  constructor(options: SimulationOptions = {}) {
    this.latencyMs = options.latencyMs ?? 0;
    this.remainingFailures = options.failures ?? 0;
    this.failOperations = options.failOperations;
  }

  /** Waits, checks cancellation, then either fails (via `fail`) or produces the result. */
  async run<T>(
    operation: string,
    signal: AbortSignal | undefined,
    produce: () => T,
    fail: () => Error,
  ): Promise<T> {
    await wait(this.latencyMs, signal);
    if (signal?.aborted) throw abortError(signal);
    const applies = this.failOperations === undefined || this.failOperations.includes(operation);
    if (applies && this.remainingFailures > 0) {
      this.remainingFailures -= 1;
      throw fail();
    }
    return produce();
  }
}
