import { createIdempotencyKey } from '@/services';

/**
 * One idempotency key per draft, so a request that is sent again can be
 * recognised as the same one. Kept in memory only, beside the drafts: the copy
 * of the request holds contact details, so nothing here may write to storage,
 * the address or a log.
 */
export interface SubmissionKeys {
  /** The same request gives the same key until it is settled. A request that differs gets a new key. */
  readonly keyFor: (draftKey: string, request: unknown) => string;
  /** True when this draft was sent and nothing has settled it, so the service may already have the request. */
  readonly isPending: (draftKey: string) => boolean;
  /** Remembers that a request may have arrived: its answer was lost, or nobody waited for it. */
  readonly markUnclear: (draftKey: string, key: string) => void;
  /** True when an earlier attempt with the present key may have arrived. */
  readonly mayHaveArrived: (draftKey: string) => boolean;
  /** Forgets the key and the copy of the request: that request is over, or the visitor cleared it. */
  readonly settle: (draftKey: string) => void;
}

export function createSubmissionKeys(): SubmissionKeys {
  const pending = new Map<
    string,
    { readonly key: string; readonly request: string; readonly isUnclear: boolean }
  >();
  return {
    keyFor: (draftKey, request) => {
      const body = JSON.stringify(request);
      const known = pending.get(draftKey);
      if (known?.request === body) return known.key;
      const key = createIdempotencyKey();
      pending.set(draftKey, { key, request: body, isUnclear: false });
      return key;
    },
    isPending: (draftKey) => pending.has(draftKey),
    markUnclear: (draftKey, key) => {
      const known = pending.get(draftKey);
      if (known?.key === key) pending.set(draftKey, { ...known, isUnclear: true });
    },
    mayHaveArrived: (draftKey) => pending.get(draftKey)?.isUnclear === true,
    settle: (draftKey) => {
      pending.delete(draftKey);
    },
  };
}
