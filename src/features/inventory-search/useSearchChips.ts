import { useIntl } from 'react-intl';

import type { NumericRange } from '@/domain';

import { useCurrency } from '../locale';
import { resultsMessages as r, searchMessages as s } from './messages';
import type { AppliedSearch } from './searchCodec';

export interface SearchChip {
  readonly id: 'keyword' | 'make' | 'model' | 'body' | 'year' | 'price';
  readonly label: string;
  /** The applied search without this filter. */
  readonly without: AppliedSearch;
}

const open: NumericRange = { from: null, to: null };

/** One removable chip per applied filter, in the order of the search form. */
export function useSearchChips(search: AppliedSearch | null): readonly SearchChip[] {
  const intl = useIntl();
  const { currency, convertFromUsd } = useCurrency();
  if (search === null) return [];

  const range = (value: NumericRange, format: (n: number) => string) => {
    if (value.from !== null && value.to !== null) {
      return intl.formatMessage(r.rangeBoth, { from: format(value.from), to: format(value.to) });
    }
    if (value.from !== null) return intl.formatMessage(r.rangeFrom, { from: format(value.from) });
    return intl.formatMessage(r.rangeTo, { to: format(value.to ?? 0) });
  };
  const year = (n: number) => intl.formatNumber(n, { useGrouping: false });
  const money = (usd: number) =>
    intl.formatNumber(convertFromUsd(usd), {
      style: 'currency',
      currency: currency.code,
      currencyDisplay: 'code',
      maximumFractionDigits: 0,
    });

  const chips: SearchChip[] = [];
  if (search.keyword !== null) {
    chips.push({
      id: 'keyword',
      label: intl.formatMessage(r.chipKeyword, { value: search.keyword }),
      without: { ...search, keyword: null },
    });
  }
  if (search.make !== null) {
    chips.push({
      id: 'make',
      label: intl.formatMessage(r.chipMake, { value: search.make }),
      without: { ...search, make: null, model: null },
    });
  }
  if (search.model !== null) {
    chips.push({
      id: 'model',
      label: intl.formatMessage(r.chipModel, { value: search.model }),
      without: { ...search, model: null },
    });
  }
  if (search.bodyType !== null) {
    chips.push({
      id: 'body',
      label: intl.formatMessage(r.chipBody, {
        value: intl.formatMessage(s.bodyTypeValue, { bodyType: search.bodyType }),
      }),
      without: { ...search, bodyType: null },
    });
  }
  if (search.year.from !== null || search.year.to !== null) {
    chips.push({
      id: 'year',
      label: intl.formatMessage(r.chipYear, { value: range(search.year, year) }),
      without: { ...search, year: open },
    });
  }
  if (search.priceUsd.from !== null || search.priceUsd.to !== null) {
    chips.push({
      id: 'price',
      label: intl.formatMessage(r.chipPrice, { value: range(search.priceUsd, money) }),
      without: { ...search, priceUsd: open },
    });
  }
  return chips;
}
