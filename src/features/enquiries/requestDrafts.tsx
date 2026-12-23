import { createContext, use, useCallback, useRef, useState, type ReactNode } from 'react';

import { createSubmissionKeys, type SubmissionKeys } from './submissionKeys';

/** Unsent request forms by draft key, and the keys of requests that were sent without a final answer. Memory only. */
interface RequestDrafts {
  readonly values: Map<string, unknown>;
  readonly keys: SubmissionKeys;
}

const RequestDraftsContext = createContext<RequestDrafts | null>(null);

/**
 * Keeps unsent request forms while the visitor looks at other pages. It sits
 * above the routes and lives only as long as the page: a reload, or closing
 * the tab, removes every draft. Contact details are in here, so nothing in
 * this module may write to storage, the address or a log.
 */
export function RequestDraftsProvider({ children }: { readonly children: ReactNode }) {
  const [drafts] = useState<RequestDrafts>(() => ({ values: new Map(), keys: createSubmissionKeys() }));
  return <RequestDraftsContext value={drafts}>{children}</RequestDraftsContext>;
}

function useRequestDrafts(): RequestDrafts {
  const drafts = use(RequestDraftsContext);
  if (drafts === null) throw new Error('Request drafts must be used inside RequestDraftsProvider');
  return drafts;
}

function discard({ values, keys }: RequestDrafts, draftKey: string): void {
  values.delete(draftKey);
  keys.settle(draftKey);
}

/** Removes one draft with its idempotency key, for example once its request is confirmed. Other drafts stay. */
export function useDiscardDraft(): (draftKey: string) => void {
  const drafts = useRequestDrafts();
  return useCallback(
    (draftKey: string) => {
      discard(drafts, draftKey);
    },
    [drafts],
  );
}

export function useSubmissionKeys(): SubmissionKeys {
  return useRequestDrafts().keys;
}

export interface RequestDraft<T> {
  readonly draft: T;
  readonly update: (patch: Partial<T>) => void;
  /** Goes back to the starting values and forgets this draft only. */
  readonly clear: () => void;
  /** True when the form differs from its starting values. */
  readonly isDirty: boolean;
  /**
   * What the form opened with: nothing, a draft that was never sent, or one
   * that was sent without a final answer, which the service may already have.
   */
  readonly restored: 'none' | 'unsent' | 'tried';
}

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The values of one request form, kept under `draftKey`. The key names what the
 * request is about (one stock ID, the general quote, one sourcing link), so a
 * draft never appears under another vehicle. Give the component that calls this
 * a React `key` with the same meaning: the draft is read once, when it mounts.
 */
export function useRequestDraft<T extends object>(draftKey: string, initial: T): RequestDraft<T> {
  const drafts = useRequestDrafts();
  const [start] = useState(initial);
  const [draft, setDraft] = useState<T>(() => (drafts.values.get(draftKey) as T | undefined) ?? start);
  const [restored, setRestored] = useState<RequestDraft<T>['restored']>(() => {
    if (!drafts.values.has(draftKey)) return 'none';
    return drafts.keys.isPending(draftKey) ? 'tried' : 'unsent';
  });
  // Browsers can fill several fields at once: each change builds on the latest values, not on the last render.
  const latest = useRef(draft);

  const update = useCallback(
    (patch: Partial<T>) => {
      const next = { ...latest.current, ...patch };
      latest.current = next;
      setDraft(next);
      if (isSame(next, start)) discard(drafts, draftKey);
      else drafts.values.set(draftKey, next);
    },
    [drafts, draftKey, start],
  );

  const clear = useCallback(() => {
    latest.current = start;
    discard(drafts, draftKey);
    setDraft(start);
    setRestored('none');
  }, [drafts, draftKey, start]);

  return { draft, update, clear, isDirty: !isSame(draft, start), restored };
}
