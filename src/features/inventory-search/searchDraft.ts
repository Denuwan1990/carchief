import {
  bodyTypeOrder,
  colourOrder,
  discountBands,
  fuelOrder,
  mileageStepsKm,
  steeringOrder,
  transmissionOrder,
  validateRange,
  type NumericRange,
} from '@/domain';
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
  /** More filters: lists of option values, and single choices as strings ('' is any). */
  readonly fuels: readonly string[];
  readonly transmissions: readonly string[];
  readonly colours: readonly string[];
  readonly steerings: readonly string[];
  readonly sourceCountries: readonly string[];
  readonly stockLocations: readonly string[];
  readonly mileageMax: string;
  readonly discount: string;
}

/** The fields edited in More filters. The drawer keeps its own copy until Apply. */
export const drawerFields = [
  'bodyType',
  'fuels',
  'transmissions',
  'mileageMax',
  'colours',
  'steerings',
  'discount',
  'sourceCountries',
  'stockLocations',
] as const;
export type DrawerDraft = Pick<SearchDraft, (typeof drawerFields)[number]>;

/** Single-value text fields that the panel edits one at a time. */
export type DraftField = {
  [K in keyof SearchDraft]: SearchDraft[K] extends string ? K : never;
}[keyof SearchDraft];

export const emptyDraft: SearchDraft = {
  keyword: '',
  make: '',
  model: '',
  bodyType: '',
  yearFrom: '',
  yearTo: '',
  priceMin: '',
  priceMax: '',
  fuels: [],
  transmissions: [],
  colours: [],
  steerings: [],
  sourceCountries: [],
  stockLocations: [],
  mileageMax: '',
  discount: '',
};

export function drawerFrom(draft: SearchDraft): DrawerDraft {
  return {
    bodyType: draft.bodyType,
    fuels: draft.fuels,
    transmissions: draft.transmissions,
    mileageMax: draft.mileageMax,
    colours: draft.colours,
    steerings: draft.steerings,
    discount: draft.discount,
    sourceCountries: draft.sourceCountries,
    stockLocations: draft.stockLocations,
  };
}

/** The drawer with every value cleared. */
export const clearDrawer = (): DrawerDraft => drawerFrom(emptyDraft);

/** Number of chosen drawer values, shown on the More filters trigger. */
export function countDrawerFilters(drawer: DrawerDraft): number {
  return drawerFields.reduce((count, field) => {
    const value = drawer[field];
    return count + (typeof value === 'string' ? (value === '' ? 0 : 1) : value.length);
  }, 0);
}

export type SearchDraftAction =
  | { readonly type: 'set'; readonly field: DraftField; readonly value: string }
  | { readonly type: 'setDrawer'; readonly value: DrawerDraft }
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
    fuels: search.fuels,
    transmissions: search.transmissions,
    colours: search.colours,
    steerings: search.steerings,
    sourceCountries: search.sourceCountries,
    stockLocations: search.stockLocations,
    mileageMax: text(search.mileageMaxKm),
    discount: text(search.discount),
  };
}

export function searchDraftReducer(state: SearchDraft, action: SearchDraftAction): SearchDraft {
  switch (action.type) {
    case 'set':
      return action.field === 'make'
        ? { ...state, make: action.value, model: '' }
        : { ...state, [action.field]: action.value };
    case 'setDrawer':
      return { ...state, ...action.value };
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

/** Valid values in option order; anything else is ignored. */
const pick = <T extends string>(allowed: readonly T[], chosen: readonly string[]): T[] =>
  allowed.filter((value) => chosen.includes(value));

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
      fuels: pick(fuelOrder, draft.fuels),
      transmissions: pick(transmissionOrder, draft.transmissions),
      colours: pick(colourOrder, draft.colours),
      steerings: pick(steeringOrder, draft.steerings),
      // Country codes are checked against the catalogue by the URL codec when the search is applied.
      sourceCountries: [...new Set(draft.sourceCountries)].sort(),
      stockLocations: [...new Set(draft.stockLocations)].sort(),
      mileageMaxKm: mileageStepsKm.find((step) => String(step) === draft.mileageMax) ?? null,
      discount: discountBands.find((band) => band === draft.discount) ?? null,
      sort,
    },
  };
}
