import { describe, expect, it } from 'vitest';

import { emptySearch, type AppliedSearch } from './searchCodec';
import {
  clearDrawer,
  countDrawerFilters,
  draftFromSearch,
  drawerFrom,
  emptyDraft,
  searchDraftReducer,
  validateDraft,
  type SearchDraft,
} from './searchDraft';

const draft = (overrides: Partial<SearchDraft> = {}): SearchDraft => ({ ...emptyDraft, ...overrides });

describe('searchDraftReducer', () => {
  it('sets a field', () => {
    expect(searchDraftReducer(emptyDraft, { type: 'set', field: 'keyword', value: 'swift' }).keyword).toBe(
      'swift',
    );
  });

  it('clears the model when the make changes, because models depend on the make', () => {
    const state = draft({ make: 'Toyota', model: 'Sienta' });
    const next = searchDraftReducer(state, { type: 'set', field: 'make', value: 'Honda' });
    expect(next).toEqual(draft({ make: 'Honda', model: '' }));
  });

  it('resets every field', () => {
    expect(searchDraftReducer(draft({ make: 'Toyota', yearFrom: '2018' }), { type: 'reset' })).toEqual(
      emptyDraft,
    );
  });

  it('syncs to the applied search (after Back, Forward or a removed chip)', () => {
    const applied: AppliedSearch = { ...emptySearch, make: 'Mazda', priceUsd: { from: 10000, to: null } };
    expect(searchDraftReducer(draft({ keyword: 'typed' }), { type: 'sync', search: applied })).toEqual(
      draft({ make: 'Mazda', priceMin: '10000' }),
    );
  });
});

describe('draftFromSearch', () => {
  it('turns an applied search into field values', () => {
    expect(
      draftFromSearch({
        ...emptySearch,
        keyword: 'hybrid',
        model: 'Sienta',
        make: 'Toyota',
        bodyType: 'mpv',
        year: { from: 2018, to: 2022 },
      }),
    ).toEqual(
      draft({
        keyword: 'hybrid',
        make: 'Toyota',
        model: 'Sienta',
        bodyType: 'mpv',
        yearFrom: '2018',
        yearTo: '2022',
      }),
    );
    expect(draftFromSearch(null)).toEqual(emptyDraft);
  });
});

describe('validateDraft', () => {
  it('turns a valid draft into an applied search and keeps the current sort', () => {
    expect(
      validateDraft(
        draft({ keyword: '  swift ', make: 'Suzuki', yearFrom: '2020', priceMax: '20000' }),
        'newestYear',
      ),
    ).toEqual({
      ok: true,
      search: {
        ...emptySearch,
        keyword: 'swift',
        make: 'Suzuki',
        year: { from: 2020, to: null },
        priceUsd: { from: null, to: 20000 },
        sort: 'newestYear',
      },
    });
  });

  it('an empty draft searches all stock', () => {
    expect(validateDraft(emptyDraft, 'recommended')).toEqual({ ok: true, search: emptySearch });
  });

  it('rejects an inverted year range on the "to" field and applies nothing', () => {
    expect(validateDraft(draft({ yearFrom: '2024', yearTo: '2018' }), 'recommended')).toEqual({
      ok: false,
      errors: { yearTo: 'inverted' },
    });
  });

  it('rejects an inverted price range', () => {
    expect(validateDraft(draft({ priceMin: '30000', priceMax: '10000' }), 'recommended')).toEqual({
      ok: false,
      errors: { priceMax: 'inverted' },
    });
  });

  it('reports both ranges at once', () => {
    const result = validateDraft(
      draft({ yearFrom: '2024', yearTo: '2018', priceMin: '30000', priceMax: '10000' }),
      'recommended',
    );
    expect(result).toEqual({ ok: false, errors: { yearTo: 'inverted', priceMax: 'inverted' } });
  });

  it('accepts equal ends', () => {
    expect(validateDraft(draft({ yearFrom: '2020', yearTo: '2020' }), 'recommended').ok).toBe(true);
  });
});

describe('More filters in the draft', () => {
  const drawer = {
    ...drawerFrom(emptyDraft),
    bodyType: 'suv',
    fuels: ['hybrid', 'diesel'],
    steerings: ['left'],
    mileageMax: '50000',
    discount: 'any',
    sourceCountries: ['GB'],
  };

  it('replaces every drawer field at once and keeps the panel fields', () => {
    const next = searchDraftReducer(draft({ make: 'Toyota' }), { type: 'setDrawer', value: drawer });
    expect(next.make).toBe('Toyota');
    expect(drawerFrom(next)).toEqual(drawer);
  });

  it('counts each chosen drawer value', () => {
    expect(countDrawerFilters(drawerFrom(emptyDraft))).toBe(0);
    expect(countDrawerFilters(drawer)).toBe(7);
  });

  it('clears the drawer fields only', () => {
    expect(clearDrawer()).toEqual(drawerFrom(emptyDraft));
    expect(countDrawerFilters(drawer)).toBeGreaterThan(0);
  });

  it('turns drawer values into the applied search in option order, starting at page 1', () => {
    const result = validateDraft(
      searchDraftReducer(emptyDraft, { type: 'setDrawer', value: drawer }),
      'recommended',
    );
    expect(result).toEqual({
      ok: true,
      search: {
        ...emptySearch,
        bodyType: 'suv',
        fuels: ['diesel', 'hybrid'],
        steerings: ['left'],
        mileageMaxKm: 50000,
        discount: 'any',
        sourceCountries: ['GB'],
        page: 1,
      },
    });
  });

  it('ignores drawer values that are not valid options', () => {
    const odd = { ...drawerFrom(emptyDraft), fuels: ['rocket'], mileageMax: '123', discount: 'half' };
    const result = validateDraft(
      searchDraftReducer(emptyDraft, { type: 'setDrawer', value: odd }),
      'recommended',
    );
    expect(result).toEqual({ ok: true, search: emptySearch });
  });

  it('reads drawer values from the applied search', () => {
    const applied: AppliedSearch = { ...emptySearch, colours: ['black'], mileageMaxKm: 20000, page: 3 };
    expect(drawerFrom(draftFromSearch(applied))).toMatchObject({ colours: ['black'], mileageMax: '20000' });
  });
});
