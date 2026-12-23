import { Pencil, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import type { InventorySort } from '@/services';
import {
  Alert,
  Button,
  ButtonLink,
  Container,
  EmptyState,
  ErrorState,
  FilterChip,
  LiveRegion,
  Pagination,
  Select,
} from '@/ui';

import { useIsSlow, useRetryFocus } from '../inventory';
import { ConnectedVehicleGrid } from '../vehicle-collection';
import { useSharedAppliedSearch } from './AppliedSearchProvider';
import { focusResults, RESULTS_HEADING_ID } from './focusWhenAvailable';
import { resultsMessages as r } from './messages';
import {
  emptySearch,
  hasAnyFilter,
  inventorySorts,
  RESULTS_PAGE_SIZE,
  searchHref,
  stockIdSearch,
  type AppliedSearch,
} from './searchCodec';
import { focusSearchField } from './SearchPanel';
import styles from './SearchResultsSection.module.css';
import { useInventorySearch } from './useInventorySearch';
import { useSearchChips } from './useSearchChips';

/**
 * Results for the search held in the URL. The count is a
 * polite status, every filter is a removable chip, and an empty result always
 * offers a way forward (no silent zero results). A corrected link is
 * explained once, even when nothing valid was left in it.
 */
export function SearchResultsSection() {
  const intl = useIntl();
  const applied = useSharedAppliedSearch();
  const { search } = applied;
  const results = useInventorySearch(search);
  const chips = useSearchChips(search);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const retry = useRetryFocus(results, headingRef);
  // The vehicles of the last search stay for a moment only: they do not belong to the filters above them.
  const isSlow = useIsSlow(results.status === 'loading');

  const go = (next: AppliedSearch | null) => {
    if (applied.apply(next)) focusResults();
  };

  // The address follows the answer without a new entry: digits that the service found become the stock ID,
  // and a page past the end (an old link, or fewer results now) becomes the last page.
  const answer = results.status === 'ready' ? results.result : undefined;
  const matchedStockId = answer?.matchedStockId ?? null;
  const servedPage = answer?.page;
  const { apply } = applied;
  useEffect(() => {
    if (search === null) return;
    if (matchedStockId !== null && matchedStockId !== search.keyword) {
      apply(stockIdSearch(search, matchedStockId), { replace: true });
    } else if (servedPage !== undefined && servedPage !== search.page) {
      apply({ ...search, page: servedPage }, { replace: true });
    }
  }, [search, matchedStockId, servedPage, apply]);

  const notice =
    applied.notice === null ? null : (
      <Alert
        tone="info"
        title={intl.formatMessage(r.noticeTitle)}
        action={
          <Button variant="text" size="sm" onPress={applied.dismissNotice}>
            {intl.formatMessage(r.noticeDismiss)}
          </Button>
        }
      >
        {intl.formatMessage(r.noticeBody, { count: applied.notice.length })}
      </Alert>
    );
  const noticeText =
    applied.notice === null
      ? ''
      : `${intl.formatMessage(r.noticeTitle)}. ${intl.formatMessage(r.noticeBody, { count: applied.notice.length })}`;

  if (search === null) {
    return (
      <>
        <LiveRegion message={noticeText} />
        {notice && <Container className={styles.noticeOnly}>{notice}</Container>}
      </>
    );
  }

  const isFiltered = hasAnyFilter(search);
  const result = results.result;
  const isReady = results.status === 'ready' && result !== undefined;
  const lastChip = chips.at(-1);

  return (
    <section aria-labelledby={RESULTS_HEADING_ID} className={styles.section}>
      <Container>
        <LiveRegion message={noticeText} />
        {notice}
        <div className={styles.header}>
          <div>
            <h2 ref={headingRef} id={RESULTS_HEADING_ID} tabIndex={-1} className={styles.heading}>
              {intl.formatMessage(isFiltered ? r.title : r.allStock)}
            </h2>
            <p role="status" className={styles.count}>
              {isReady ? intl.formatMessage(r.count, { count: result.total }) : ''}
            </p>
            {isReady && result.pageCount > 1 && (
              <p className={styles.range}>
                {intl.formatMessage(r.range, {
                  from: (result.page - 1) * RESULTS_PAGE_SIZE + 1,
                  to: (result.page - 1) * RESULTS_PAGE_SIZE + result.items.length,
                  total: result.total,
                })}
              </p>
            )}
            <p className={styles.sample}>{intl.formatMessage(r.sample)}</p>
          </div>
          <div className={styles.tools}>
            <Select
              label={intl.formatMessage(r.sort)}
              labelPlacement="inline"
              value={search.sort}
              options={inventorySorts.map((sort) => ({
                value: sort,
                label: intl.formatMessage(r.sortValue, { sort }),
              }))}
              onChange={(value) => {
                const sort = inventorySorts.find((candidate) => candidate === value);
                if (sort !== undefined) go({ ...search, sort: sort satisfies InventorySort, page: 1 });
              }}
            />
            <Button variant="outline" size="sm" startIcon={Pencil} onPress={focusSearchField}>
              {intl.formatMessage(r.editSearch)}
            </Button>
            {/* Ends the search on the same page; focus starts again in the now empty search field. */}
            <Link className={styles.close} to="/" onClick={focusSearchField}>
              {intl.formatMessage(r.clearSearch)}
            </Link>
          </div>
        </div>
        {isReady && result.matchedStockId !== null && (
          <p className={styles.exact}>
            {intl.formatMessage(r.exactMatch, {
              // First strong isolate keeps the stock ID left to right inside an Arabic sentence.
              stockId: `\u2068${result.matchedStockId}\u2069`,
            })}
          </p>
        )}
        {chips.length > 0 && (
          <div role="group" aria-label={intl.formatMessage(r.activeFilters)} className={styles.chips}>
            {chips.map((chip) => (
              <FilterChip
                key={chip.id}
                label={chip.label}
                removeLabel={intl.formatMessage(r.removeFilter, { filter: chip.label })}
                onRemove={() => {
                  go(chip.without);
                }}
              />
            ))}
            <Button
              variant="text"
              size="sm"
              startIcon={X}
              onPress={() => {
                go(emptySearch);
              }}
            >
              {intl.formatMessage(r.clearAll)}
            </Button>
          </div>
        )}
        {results.status === 'error' || results.isRetrying ? (
          <ErrorState
            title={intl.formatMessage(r.errorTitle)}
            description={intl.formatMessage(r.errorDescription)}
            retryLabel={intl.formatMessage(r.retry)}
            retryingLabel={intl.formatMessage(r.retrying)}
            isRetrying={results.isRetrying}
            onRetry={retry}
            headingLevel={3}
          />
        ) : isReady && result.total === 0 ? (
          <EmptyState
            headingLevel={3}
            title={intl.formatMessage(r.emptyTitle)}
            description={intl.formatMessage(r.emptyDescription)}
            actions={
              <>
                {lastChip !== undefined && (
                  <Button
                    variant="secondary"
                    onPress={() => {
                      go(lastChip.without);
                    }}
                  >
                    {intl.formatMessage(r.removeLast)}
                  </Button>
                )}
                <ButtonLink variant="outline" href="/find-a-car">
                  {intl.formatMessage(r.findCar)}
                </ButtonLink>
              </>
            }
          />
        ) : (
          <>
            <ConnectedVehicleGrid
              labelledBy={RESULTS_HEADING_ID}
              vehicles={result?.items ?? []}
              isLoading={result === undefined || isSlow}
              headingLevel={3}
            />
            {isReady && (
              <Pagination
                className={styles.pagination}
                label={intl.formatMessage(r.pages)}
                page={result.page}
                pageCount={result.pageCount}
                hrefFor={(page) => searchHref({ ...search, page })}
                previousLabel={intl.formatMessage(r.previousPage)}
                nextLabel={intl.formatMessage(r.nextPage)}
                pageLabel={(page) => intl.formatMessage(r.page, { page })}
                onNavigate={focusResults}
              />
            )}
          </>
        )}
      </Container>
    </section>
  );
}
