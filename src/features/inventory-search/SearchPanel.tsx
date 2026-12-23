import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useCallback, useId, useMemo, useReducer, useState } from 'react';
import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import { Button, Combobox, Select, type ComboboxItem, type SelectOption } from '@/ui';

import { useDestination, useDestinationNames } from '../destination';
import { useInventory } from '../inventory';
import { useCurrency } from '../locale';
import { focusResults, focusWhenAvailable } from './focusWhenAvailable';
import { searchMessages as m } from './messages';
import { MoreFiltersDrawer } from './MoreFiltersDrawer';
import { newestSearchYear, resolveSearch, serializeSearch, toInventoryQuery } from './searchCodec';
import {
  draftFromSearch,
  drawerFrom,
  searchDraftReducer,
  validateDraft,
  type DraftErrors,
  type DraftField,
  type DrawerDraft,
} from './searchDraft';
import styles from './SearchPanel.module.css';
import { useSharedAppliedSearch } from './AppliedSearchProvider';

/** Price steps in USD; labels follow the display currency. */
export const priceStepsUsd = [5000, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 75000, 100000] as const;
const firstYear = 2008;
export const SEARCH_FORM_ID = 'vehicle-search';

/** Prefix of the stock ID suggestions in the keyword field. */
const STOCK_SUGGESTION_PREFIX = 'stock:';

/** Moves focus to the first search field, for "Edit search" and the header search entry. */
export function focusSearchField(): void {
  const field = document.getElementById(SEARCH_FORM_ID)?.querySelector<HTMLElement>('input, select');
  field?.focus();
}

/**
 * The homepage search, joined to the hero and never rotating with it.
 * Edits stay in a local draft until Search; the applied search lives in the
 * URL. Inverted ranges are refused with a linked message instead of returning
 * zero results.
 */
export function SearchPanel() {
  const intl = useIntl();
  const { catalogue, source } = useInventory();
  const { currency, convertFromUsd } = useCurrency();
  const { port } = useDestination();
  const { portName } = useDestinationNames();
  const applied = useSharedAppliedSearch();
  const [draft, dispatch] = useReducer(searchDraftReducer, applied.search, draftFromSearch);
  const [errors, setErrors] = useState<DraftErrors>({});
  const ids = { keyword: useId(), yearTo: useId(), priceMax: useId(), guidance: useId() };

  const appliedKey = applied.search === null ? '' : serializeSearch(applied.search);
  const [syncedKey, setSyncedKey] = useState(appliedKey);
  if (syncedKey !== appliedKey) {
    // Back, Forward, a removed chip or a shortcut changed the applied search: show it in the fields.
    setSyncedKey(appliedKey);
    dispatch({ type: 'sync', search: applied.search });
    setErrors({});
  }

  const set = (field: DraftField) => (value: string) => {
    dispatch({ type: 'set', field, value });
    if (field === 'yearFrom' || field === 'yearTo') {
      setErrors((current) => (current.priceMax === undefined ? {} : { priceMax: current.priceMax }));
    }
    if (field === 'priceMin' || field === 'priceMax') {
      setErrors((current) => (current.yearTo === undefined ? {} : { yearTo: current.yearTo }));
    }
  };

  const submit = (nextDraft = draft) => {
    const result = validateDraft(nextDraft, applied.search?.sort ?? 'recommended');
    if (!result.ok) {
      setErrors(result.errors);
      const first = result.errors.yearTo ? ids.yearTo : ids.priceMax;
      focusWhenAvailable(first);
      return;
    }
    setErrors({});
    const next = resolveSearch(result.search, catalogue);
    // Focus is on its way to the results. A corrected text ("stk 165047") that reached a focused
    // field would count as typing and open the suggestions again.
    if ((next.keyword ?? '') !== nextDraft.keyword) document.getElementById(ids.keyword)?.blur();
    // Show what is applied, also when the address does not change: a stock ID search ignores the filters.
    dispatch({ type: 'sync', search: next });
    applied.apply(next);
    focusResults();
  };

  /**
   * A chosen stock ID suggestion names one exact vehicle, so the search runs
   * at once. Make and model suggestions only fill the field: the visitor may
   * still add filters before pressing Search.
   */
  const chooseSuggestion = (id: string | null) => {
    if (!id?.startsWith(STOCK_SUGGESTION_PREFIX)) return;
    const stockId = id.slice(STOCK_SUGGESTION_PREFIX.length);
    dispatch({ type: 'set', field: 'keyword', value: stockId });
    submit({ ...draft, keyword: stockId });
  };

  const keywordItems = useMemo<ComboboxItem[]>(
    () => [
      ...catalogue.makes.flatMap((make) =>
        make.models.map((model) => ({
          id: `model:${make.name}:${model.name}`,
          label: `${make.name} ${model.name}`,
          description: intl.formatMessage(m.modelSuggestion),
        })),
      ),
      ...(catalogue.stockIds ?? []).map((stockId) => ({
        id: `${STOCK_SUGGESTION_PREFIX}${stockId}`,
        label: stockId,
        description: intl.formatMessage(m.stockIdSuggestion),
      })),
    ],
    [catalogue, intl],
  );

  const makeOptions: SelectOption[] = catalogue.makes.map((make) => ({ value: make.name, label: make.name }));
  const modelOptions: SelectOption[] =
    catalogue.makes
      .find((make) => make.name === draft.make)
      ?.models.map((model) => ({
        value: model.name,
        label: model.name,
      })) ?? [];
  const lastYear = newestSearchYear(catalogue, new Date());
  const yearOptions: SelectOption[] = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
    const year = String(lastYear - index);
    return { value: year, label: year };
  });
  const priceOptions: SelectOption[] = priceStepsUsd.map((usd) => ({
    value: String(usd),
    label: intl.formatNumber(convertFromUsd(usd), {
      style: 'currency',
      currency: currency.code,
      currencyDisplay: 'code',
      notation: 'compact',
      // Set explicitly: older engines derive a minimum from the currency and show "10.0K".
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }),
  }));
  const any = intl.formatMessage(m.any);

  // The drawer asks how many vehicles its edited filters would match, combined with the panel fields.
  const countMatches = useCallback(
    async (drawer: DrawerDraft, signal: AbortSignal) => {
      const result = validateDraft({ ...draft, ...drawer }, 'recommended');
      if (!result.ok) return Promise.reject(new Error('Invalid range'));
      // Only the total is shown, so one vehicle is enough.
      const found = await source.search({ ...toInventoryQuery(result.search), pageSize: 1 }, signal);
      return found.total;
    },
    [draft, source],
  );

  return (
    <form
      id={SEARCH_FORM_ID}
      role="search"
      aria-label={intl.formatMessage(m.form)}
      className={styles.panel}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      noValidate
    >
      <div className={styles.fields}>
        <Combobox
          id={ids.keyword}
          className={styles.keyword}
          label={intl.formatMessage(m.keyword)}
          placeholder={intl.formatMessage(m.keywordPlaceholder, { example: 'STK165047' })}
          items={keywordItems}
          emptyMessage={intl.formatMessage(m.keywordEmpty)}
          toggleLabel={intl.formatMessage(m.keywordToggle)}
          allowsCustomValue
          inputValue={draft.keyword}
          onInputChange={set('keyword')}
          onSelectionChange={chooseSuggestion}
        />
        <Select
          className={styles.make}
          label={intl.formatMessage(m.make)}
          placeholder={intl.formatMessage(m.anyMake)}
          options={makeOptions}
          value={draft.make}
          onChange={set('make')}
        />
        <Select
          className={styles.model}
          label={intl.formatMessage(m.model)}
          placeholder={intl.formatMessage(draft.make === '' ? m.chooseMakeFirst : m.anyModel)}
          options={modelOptions}
          value={draft.model}
          onChange={set('model')}
          isDisabled={draft.make === ''}
        />
        <fieldset className={styles.range}>
          <legend className={styles.legend}>{intl.formatMessage(m.year)}</legend>
          <div className={styles.pair}>
            <Select
              label={intl.formatMessage(m.from)}
              labelPlacement="inline"
              placeholder={any}
              options={yearOptions}
              value={draft.yearFrom}
              onChange={set('yearFrom')}
            />
            <Select
              id={ids.yearTo}
              label={intl.formatMessage(m.to)}
              labelPlacement="inline"
              placeholder={any}
              options={yearOptions}
              value={draft.yearTo}
              onChange={set('yearTo')}
              errorMessage={errors.yearTo ? intl.formatMessage(m.yearInverted) : undefined}
            />
          </div>
        </fieldset>
        <fieldset className={styles.range}>
          <legend className={styles.legend}>
            {intl.formatMessage(m.price, { currency: currency.code })}
          </legend>
          <div className={styles.pair}>
            <Select
              label={intl.formatMessage(m.min)}
              labelPlacement="inline"
              placeholder={any}
              options={priceOptions}
              value={draft.priceMin}
              onChange={set('priceMin')}
            />
            <Select
              id={ids.priceMax}
              label={intl.formatMessage(m.max)}
              labelPlacement="inline"
              placeholder={any}
              options={priceOptions}
              value={draft.priceMax}
              onChange={set('priceMax')}
              errorMessage={errors.priceMax ? intl.formatMessage(m.priceInverted) : undefined}
            />
          </div>
        </fieldset>
        <div className={styles.submit}>
          <Button type="submit" variant="primary" startIcon={Search} fullWidth>
            {intl.formatMessage(m.submit)}
          </Button>
        </div>
      </div>

      <div className={styles.secondary}>
        <div className={styles.tools}>
          <MoreFiltersDrawer
            value={drawerFrom(draft)}
            catalogue={catalogue}
            countMatches={countMatches}
            triggerIcon={SlidersHorizontal}
            onApply={(drawer) => {
              const next = searchDraftReducer(draft, { type: 'setDrawer', value: drawer });
              dispatch({ type: 'setDrawer', value: drawer });
              submit(next);
            }}
          />
          <Button
            variant="text"
            startIcon={RotateCcw}
            onPress={() => {
              dispatch({ type: 'reset' });
              setErrors({});
            }}
          >
            {intl.formatMessage(m.reset)}
          </Button>
        </div>
        <div role="group" className={styles.guidance} aria-labelledby={ids.guidance}>
          <span id={ids.guidance} className={styles.guidanceTitle}>
            {intl.formatMessage(m.newToImporting)}
          </span>
          <ul className={styles.guidanceLinks}>
            <li>
              <Link to="/#how-heading">{intl.formatMessage(m.howImporting)}</Link>
            </li>
            <li>
              <Link to="/guides/price-includes">{intl.formatMessage(m.priceIncludes)}</Link>
            </li>
            <li>
              <Link to="/guides/shipping">
                {intl.formatMessage(m.shippingTo, { port: port === null ? 'none' : portName(port) })}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </form>
  );
}
