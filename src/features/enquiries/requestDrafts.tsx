import { createContext, use, useCallback, useRef, useState, type ReactNode } from 'react';

/** Unsent request forms by draft key. A plain object in memory, never written anywhere. */
type RequestDrafts = Map<string, unknown>;

const RequestDraftsContext = createContext<RequestDrafts | null>(null);

/**
 * Keeps unsent request forms while the visitor looks at other pages. It sits
 * above the routes and lives only as long as the page: a reload, or closing
 * the tab, removes every draft. Contact details are in here, so nothing in
 * this module may write to storage, the address or a log.
 */
export function RequestDraftsProvider({ children }: { readonly children: ReactNode }) {
  const [drafts] = useState<RequestDrafts>(() => new Map());
  return <RequestDraftsContext value={drafts}>{children}</RequestDraftsContext>;
}

function useRequestDrafts(): RequestDrafts {
  const drafts = use(RequestDraftsContext);
  if (drafts === null) throw new Error('Request drafts must be used inside RequestDraftsProvider');
  return drafts;
}

/** Removes one draft, for example once its request is sent. Other drafts stay. */
export function useDiscardDraft(): (key: string) => void {
  const drafts = useRequestDrafts();
  return useCallback(
    (key: string) => {
      drafts.delete(key);
    },
    [drafts],
  );
}

export interface RequestDraft<T> {
  readonly draft: T;
  readonly update: (patch: Partial<T>) => void;
  /** Goes back to the starting values and forgets this draft only. */
  readonly clear: () => void;
  /** True when the form differs from its starting values. */
  readonly isDirty: boolean;
  /** True when the form opened with an earlier draft. */
  readonly wasRestored: boolean;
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
  const [draft, setDraft] = useState<T>(() => (drafts.get(draftKey) as T | undefined) ?? start);
  const [wasRestored, setWasRestored] = useState(() => drafts.has(draftKey));
  // Browsers can fill several fields at once: each change builds on the latest values, not on the last render.
  const latest = useRef(draft);

  const update = useCallback(
    (patch: Partial<T>) => {
      const next = { ...latest.current, ...patch };
      latest.current = next;
      setDraft(next);
      if (isSame(next, start)) drafts.delete(draftKey);
      else drafts.set(draftKey, next);
    },
    [drafts, draftKey, start],
  );

  const clear = useCallback(() => {
    latest.current = start;
    drafts.delete(draftKey);
    setDraft(start);
    setWasRestored(false);
  }, [drafts, draftKey, start]);

  return { draft, update, clear, isDirty: !isSame(draft, start), wasRestored };
}
