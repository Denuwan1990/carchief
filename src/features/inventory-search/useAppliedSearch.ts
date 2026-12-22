import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { useInventory } from '../inventory';
import {
  campaignParams,
  isSameSearch,
  parseSearch,
  serializeSearch,
  type AppliedSearch,
  type SearchIssue,
} from './searchCodec';

export interface ApplyOptions {
  /** Replace the current history entry, for a correction the visitor did not ask for (a page past the end). */
  readonly replace?: boolean | undefined;
}

export interface AppliedSearchState {
  /** The search in the URL, or null when the home page shows its collections. */
  readonly search: AppliedSearch | null;
  /** Values removed from the URL when it was normalised; shown once as a polite notice. */
  readonly notice: readonly SearchIssue[] | null;
  /**
   * Applies a search with a new history entry (Search, Apply, a chip, a
   * shortcut). Returns false and changes nothing when it equals the current one.
   */
  readonly apply: (next: AppliedSearch | null, options?: ApplyOptions) => boolean;
  readonly dismissNotice: () => void;
}

/**
 * The URL is the source of truth for the applied search.
 * A URL that is not canonical is replaced (never pushed), so Back does not
 * land on the invalid version; dropped values become a notice. Campaign
 * parameters stay behind the search until the visitor's next step.
 */
export function useAppliedSearch(): AppliedSearchState {
  const { catalogue } = useInventory();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const parsed = useMemo(() => parseSearch(params, catalogue), [params, catalogue]);
  const [notice, setNotice] = useState<readonly SearchIssue[] | null>(null);
  const [noticedUrl, setNoticedUrl] = useState<string | null>(null);

  const current = location.search.replace(/^\?/, '');
  const target = [parsed.canonical, campaignParams(params)].filter((part) => part !== '').join('&');
  const needsReplace = current !== target;
  // Record the dropped values once per non-canonical URL (adjusting state while rendering, not in an effect).
  if (needsReplace && parsed.issues.length > 0 && noticedUrl !== current) {
    setNoticedUrl(current);
    setNotice(parsed.issues);
  }
  useEffect(() => {
    if (!needsReplace) return;
    void navigate(
      {
        pathname: location.pathname,
        search: target === '' ? '' : `?${target}`,
        hash: location.hash,
      },
      { replace: true },
    );
  }, [needsReplace, target, navigate, location.pathname, location.hash]);

  const apply = useCallback(
    (next: AppliedSearch | null, options?: ApplyOptions) => {
      if (isSameSearch(next, parsed.search)) return false;
      setNotice(null);
      const replace = options?.replace === true;
      // A correction stays on the landing address, so it keeps the campaign parameters; the visitor's own search does not.
      const query = [next === null ? '' : serializeSearch(next), replace ? campaignParams(params) : '']
        .filter((part) => part !== '')
        .join('&');
      void navigate(query === '' ? '/' : `/?${query}`, { replace });
      return true;
    },
    [navigate, params, parsed.search],
  );

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  return { search: parsed.search, notice, apply, dismissNotice };
}
