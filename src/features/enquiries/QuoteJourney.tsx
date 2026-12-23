import type { RefObject } from 'react';
import { useIntl } from 'react-intl';

import { parseStockId, vehicleTitle, type VehicleSummary } from '@/domain';
import { Alert, ButtonLink, ErrorState, LtrIsolate, Skeleton } from '@/ui';

import { useGuardedRequest, useInventory, useRetryFocus } from '../inventory';
import { similarCarHref, vehicleMessages } from '../vehicle-collection';
import styles from './Enquiry.module.css';
import { enquiryMessages as e, quoteMessages as m } from './messages';
import { QuoteForm } from './QuoteForm';

export interface QuoteJourneyProps {
  /** The `stock` query value, unvalidated; null for a general quote. */
  readonly stock: string | null;
  /** The page heading. It takes focus when Try again replaces the error with the answer. */
  readonly headingRef?: RefObject<HTMLElement | null> | undefined;
}

/**
 * Chooses the right quotation path: a vehicle quote for an in-stock vehicle,
 * an explanation with alternatives for a reserved or unavailable one, and the
 * general form (with a notice) when the stock ID is unknown or not valid. A
 * lookup that fails says so, with Try again: it never means that the stock ID is unknown.
 * Anyone can write an address, so its text is never shown: only a stock ID that
 * parses is named, in its usual form.
 */
export function QuoteJourney({ stock, headingRef }: QuoteJourneyProps) {
  const intl = useIntl();
  const { source } = useInventory();
  const stockId = stock === null ? null : parseStockId(stock);
  const lookup = useGuardedRequest<VehicleSummary | null>(stockId, (signal) =>
    stockId === null ? Promise.resolve(null) : source.getByStockId(stockId, signal),
  );

  const retry = useRetryFocus(lookup, headingRef);

  // Keyed, so moving between vehicles or to a general quote never carries one request's state into another.
  if (stock === null) return <QuoteForm key="general" vehicle={null} />;
  if (stockId !== null && (lookup.status === 'error' || lookup.isRetrying)) {
    return (
      <>
        <ErrorState
          title={intl.formatMessage(e.vehicleFailedTitle)}
          description={intl.formatMessage(e.vehicleFailedBody, { stockId: `\u2068${stockId}\u2069` })}
          retryLabel={intl.formatMessage(e.tryAgain)}
          retryingLabel={intl.formatMessage(vehicleMessages.loading)}
          onRetry={retry}
          isRetrying={lookup.isRetrying}
        />
        <QuoteForm vehicle={null} />
      </>
    );
  }
  if (stockId !== null && (lookup.status === 'loading' || lookup.status === 'idle')) {
    return (
      <div className={styles.loading} role="status" aria-label={intl.formatMessage(vehicleMessages.loading)}>
        <Skeleton shape="block" blockSize="8rem" />
      </div>
    );
  }
  const vehicle = lookup.data ?? null;
  if (vehicle === null) {
    return (
      <>
        <Alert tone="info">
          {stockId === null
            ? intl.formatMessage(m.invalidStock)
            : intl.formatMessage(m.notFound, { stockId: `\u2068${stockId}\u2069` })}
        </Alert>
        <QuoteForm vehicle={null} />
      </>
    );
  }
  if (vehicle.availability !== 'inStock') {
    return (
      <Alert
        tone="warning"
        headingLevel={2}
        title={intl.formatMessage(vehicleMessages.previewNotQuotable, { availability: vehicle.availability })}
        action={
          <div className={styles.actions}>
            <ButtonLink href={similarCarHref(vehicle)}>
              {intl.formatMessage(vehicleMessages.findSimilar)}
            </ButtonLink>
            <ButtonLink variant="outline" href="/quote">
              {intl.formatMessage(vehicleMessages.generalQuote)}
            </ButtonLink>
          </div>
        }
      >
        <p>
          <bdi>{vehicleTitle(vehicle)}</bdi>
        </p>
        <p>
          {intl.formatMessage(vehicleMessages.stockIdLabel)} <LtrIsolate>{vehicle.stockId}</LtrIsolate>
        </p>
      </Alert>
    );
  }
  return <QuoteForm key={vehicle.stockId} vehicle={vehicle} />;
}
