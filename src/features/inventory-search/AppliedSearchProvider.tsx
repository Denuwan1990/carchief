import { createContext, use, type ReactNode } from 'react';

import { useAppliedSearch, type AppliedSearchState } from './useAppliedSearch';

const AppliedSearchContext = createContext<AppliedSearchState | null>(null);

/**
 * One reader of the URL for the whole home page, so the normalisation notice
 * is recorded once and shown once, even when the link held no valid search.
 */
export function AppliedSearchProvider({ children }: { readonly children: ReactNode }) {
  const state = useAppliedSearch();
  return <AppliedSearchContext value={state}>{children}</AppliedSearchContext>;
}

export function useSharedAppliedSearch(): AppliedSearchState {
  const state = use(AppliedSearchContext);
  if (state === null) throw new Error('useSharedAppliedSearch must be used inside AppliedSearchProvider');
  return state;
}
