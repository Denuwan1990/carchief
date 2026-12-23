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
  /** Forgets the key and the copy of the request: that request is over, or the visitor cleared it. */
  readonly settle: (draftKey: string) => void;
}

/** A random UUID (version 4). `crypto.randomUUID` is missing on a page opened over plain HTTP, `getRandomValues` is not. */
function randomKey(): string {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte, index) => {
    const value = index === 6 ? (byte & 0x0f) | 0x40 : index === 8 ? (byte & 0x3f) | 0x80 : byte;
    return value.toString(16).padStart(2, '0');
  }).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export function createSubmissionKeys(): SubmissionKeys {
  const pending = new Map<string, { readonly key: string; readonly request: string }>();
  return {
    keyFor: (draftKey, request) => {
      const body = JSON.stringify(request);
      const known = pending.get(draftKey);
      if (known?.request === body) return known.key;
      const key = randomKey();
      pending.set(draftKey, { key, request: body });
      return key;
    },
    isPending: (draftKey) => pending.has(draftKey),
    settle: (draftKey) => {
      pending.delete(draftKey);
    },
  };
}
