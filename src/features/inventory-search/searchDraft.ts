import { bodyTypeOrder, validateRange, type NumericRange } from '@/domain';
import type { InventorySort } from '@/services';

import { emptySearch, type AppliedSearch } from './searchCodec';

/** Unsubmitted values in the search panel and More Filters, kept as field strings until Search. */
export interface SearchDraft {
  readonly keyword: string;
  readonly make: string;
  readonly model: string;
  readonly bodyType: string;
  readonly yearFrom: string;
  readonly yearTo: string;
  /** USD amounts: option values stay in the base currency whatever the display currency. */
  readonly priceMin: string;
  readonly priceMax: string;
}

export type DraftField = keyof SearchDraft;

export const emptyDraft: SearchDraft = {
  keyword: '',
  make: '',
  model: '',
  bodyType: '',
  yearFrom: '',
  yearTo: '',
  priceMin: '',
  priceMax: '',
};

export type SearchDraftAction =
  | { readonly type: 'set'; readonly field: DraftField; readonly value: string }
  | { readonly type: 'reset' }
  | { readonly type: 'sync'; readonly search: AppliedSearch | null };

const text = (value: number | string | null) => (value === null ? '' : String(value));

export function draftFromSearch(search: AppliedSearch | null): SearchDraft {
  if (search === null) return emptyDraft;
  return {
    keyword: text(search.keyword),
    make: text(search.make),
    model: text(search.model),
    bodyType: text(search.bodyType),
    yearFrom: text(search.year.from),
    yearTo: text(search.year.to),
    priceMin: text(search.priceUsd.from),
    priceMax: text(search.priceUsd.to),
  };
}

export function searchDraftReducer(state: SearchDraft, action: SearchDraftAction): SearchDraft {
  switch (action.type) {
    case 'set':
      return action.field === 'make'
        ? { ...state, make: action.value, model: '' }
        : { ...state, [action.field]: action.value };
    case 'reset':
      return emptyDraft;
    case 'sync':
      return draftFromSearch(action.search);
  }
}

export type DraftError = 'inverted';
export type DraftErrors = Partial<Record<'yearTo' | 'priceMax', DraftError>>;
export type DraftValidation =
  | { readonly ok: true; readonly search: AppliedSearch }
  | { readonly ok: false; readonly errors: DraftErrors };

const toNumber = (value: string): number | null => {
  const trimmed = value.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
};

const range = (from: string, to: string): NumericRange => ({ from: toNumber(from), to: toNumber(to) });

/**
 * Checks the draft with the same range rule as the URL codec:
 * an inverted range is an error on its "to" field, never a silent zero results.
 */
export function validateDraft(draft: SearchDraft, sort: InventorySort): DraftValidation {
  const year = range(draft.yearFrom, draft.yearTo);
  const priceUsd = range(draft.priceMin, draft.priceMax);
  const errors: DraftErrors = {
    ...(validateRange(year).valid ? {} : { yearTo: 'inverted' as const }),
    ...(validateRange(priceUsd).valid ? {} : { priceMax: 'inverted' as const }),
  };
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const keyword = draft.keyword.trim().replace(/\s+/g, ' ');
  return {
    ok: true,
    search: {
      ...emptySearch,
      keyword: keyword === '' ? null : keyword,
      make: draft.make === '' ? null : draft.make,
      model: draft.make === '' || draft.model === '' ? null : draft.model,
      bodyType: bodyTypeOrder.find((type) => type === draft.bodyType) ?? null,
      year,
      priceUsd,
      sort,
    },
  };
}
