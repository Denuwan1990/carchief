import { useIntl } from 'react-intl';

import type { NumericRange } from '@/domain';

import { useCountryName, useCurrency } from '../locale';
import { vehicleMessages as v } from '../vehicle-collection';
import { filterMessages as f } from './filterMessages';
import { resultsMessages as r, searchMessages as s } from './messages';
import type { AppliedSearch } from './searchCodec';

export interface SearchChip {
  /** Stable key, for example `make` or `fuel:hybrid`. */
  readonly id: string;
  readonly label: string;
  /** The applied search without this filter, back on page 1. */
  readonly without: AppliedSearch;
}

const open: NumericRange = { from: null, to: null };

/** One removable chip per applied filter, in the order of the search form. */
export function useSearchChips(search: AppliedSearch | null): readonly SearchChip[] {
  const intl = useIntl();
  const { currency, convertFromUsd } = useCurrency();
  const countryName = useCountryName();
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
  /** One chip per chosen value of a list filter; removing it keeps the other values. */
  const addList = <
    K extends 'fuels' | 'transmissions' | 'colours' | 'steerings' | 'sourceCountries' | 'stockLocations',
  >(
    field: K,
    label: (value: AppliedSearch[K][number]) => string,
  ) => {
    const values = search[field] as readonly AppliedSearch[K][number][];
    for (const value of values) {
      chips.push({
        id: `${field}:${value}`,
        label: label(value),
        without: { ...search, [field]: values.filter((entry) => entry !== value) },
      });
    }
  };
  addList('fuels', (fuel) =>
    intl.formatMessage(f.chipFuel, { value: intl.formatMessage(v.fuelValue, { fuel }) }),
  );
  addList('transmissions', (transmission) =>
    intl.formatMessage(f.chipTransmission, {
      value: intl.formatMessage(v.transmissionValue, { transmission }),
    }),
  );
  addList('colours', (colour) =>
    intl.formatMessage(f.chipColour, { value: intl.formatMessage(v.colourValue, { colour }) }),
  );
  addList('steerings', (steering) => intl.formatMessage(v.steeringValue, { steering }));
  addList('sourceCountries', (code) => intl.formatMessage(f.chipSourceCountry, { value: countryName(code) }));
  addList('stockLocations', (code) => intl.formatMessage(f.chipStockLocation, { value: countryName(code) }));
  if (search.mileageMaxKm !== null) {
    chips.push({
      id: 'mileage',
      label: intl.formatMessage(f.mileageUpTo, { km: search.mileageMaxKm }),
      without: { ...search, mileageMaxKm: null },
    });
  }
  if (search.discount !== null) {
    chips.push({
      id: 'discount',
      label: intl.formatMessage(f.discountBand, { band: search.discount }),
      without: { ...search, discount: null },
    });
  }
  // Removing a filter changes the result set, so the list starts again at page 1.
  return chips.map((chip) => ({ ...chip, without: { ...chip.without, page: 1 } }));
}
