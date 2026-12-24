import { useIntl } from 'react-intl';

import { completeStockIds, findNamedVehicle, parseStockId, type SearchCatalogue } from '@/domain';

import { useInventory } from '../inventory';
import { useSharedAppliedSearch } from './AppliedSearchProvider';
import { resultsMessages as r, searchMessages as s } from './messages';
import { hasAnyFilter } from './searchCodec';

/**
 * What a keyword names: a stock ID, or a make or model in the catalogue's
 * spelling. An ID that a complete list does not hold names nothing. Without a
 * complete list only a request could tell, so an ID in the right form counts.
 */
function namedByKeyword(catalogue: SearchCatalogue, keyword: string): string | null {
  const stockId = parseStockId(keyword);
  if (stockId === null) return findNamedVehicle(catalogue, keyword);
  return completeStockIds(catalogue)?.includes(stockId) === false ? null : stockId;
}

/**
 * What the browser tab calls the applied search, or null without one. Anyone
 * can write an address, so the title holds only what the site knows itself: a
 * stock ID in its usual form, a make, a model and a body type. Any other
 * keyword is left out, and the other filters do not change the title.
 */
export function useSearchTitle(): string | null {
  const intl = useIntl();
  const { catalogue } = useInventory();
  const { search } = useSharedAppliedSearch();
  if (search === null) return null;
  if (!hasAnyFilter(search)) return intl.formatMessage(r.allStock);

  const { keyword, make, model, bodyType } = search;
  const vehicle = make === null ? null : [make, model].filter((part) => part !== null).join(' ');
  const named = keyword === null ? null : namedByKeyword(catalogue, keyword);
  const parts = [
    // "Toyota" typed and also chosen is named once, in its fuller form.
    vehicle !== null && named?.includes(vehicle) ? null : vehicle,
    named !== null && vehicle?.includes(named) && vehicle !== named ? null : named,
    bodyType === null ? null : intl.formatMessage(s.bodyTypeValue, { bodyType }),
  ].filter((part) => part !== null);
  if (parts.length === 0) return intl.formatMessage(r.pageTitle);
  const subject = parts.reduce((first, second) => intl.formatMessage(r.pageTitlePair, { first, second }));
  return intl.formatMessage(r.pageTitleNamed, { subject });
}
