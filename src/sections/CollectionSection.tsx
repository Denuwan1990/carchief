import { ArrowRight, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useIntl } from 'react-intl';

import { useDestination, useDestinationNames } from '@/features/destination';
import { useCollection, useRetryFocus } from '@/features/inventory';
import { ConnectedVehicleGrid } from '@/features/vehicle-collection';
import { Button, ButtonLink, Container, EmptyState, ErrorState, Surface, cx, useMediaQuery } from '@/ui';

import { sourcingHref } from './infoPages';
import { collectionMessages as m, sectionMessages } from './messages';
import section from './section.module.css';
import { SectionHeading } from './SectionHeading';

export type CollectionKind = 'latestArrivals' | 'premium' | 'recommended';

/** Phones show this many vehicles first; the rest follow on "Show more". */
export const PHONE_INITIAL_VEHICLES = 4;
const WIDE_QUERY = '(width >= 48em)';

const config = {
  latestArrivals: { id: 'latest-heading', title: m.latestTitle, description: m.latestDescription },
  premium: { id: 'premium-heading', title: m.premiumTitle, description: m.premiumDescription },
  recommended: {
    id: 'recommended-heading',
    title: m.recommendedTitle,
    description: m.recommendedDescription,
  },
} as const;

/**
 * A curated homepage collection. Every collection renders
 * through the same connected grid, so save and compare state is shared by
 * stock ID. Loading, empty and error states each offer a next step.
 */
export function CollectionSection({ kind }: { readonly kind: CollectionKind }) {
  const intl = useIntl();
  const collection = useCollection(kind);
  const { port } = useDestination();
  const { portName } = useDestinationNames();
  const { id, title, description } = config[kind];
  const isPremium = kind === 'premium';
  const isWide = useMediaQuery(WIDE_QUERY);
  const [isExpanded, setIsExpanded] = useState(false);
  const focusFirstRevealed = useRef(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { status, isRetrying } = collection;
  const retry = useRetryFocus(
    { status: status === 'empty' ? 'ready' : status, isRetrying, retry: collection.retry },
    headingRef,
  );
  const isReady = status === 'ready';
  const hiddenCount =
    isWide || isExpanded || !isReady ? 0 : Math.max(0, collection.vehicles.length - PHONE_INITIAL_VEHICLES);
  const shownVehicles =
    hiddenCount > 0 ? collection.vehicles.slice(0, PHONE_INITIAL_VEHICLES) : collection.vehicles;

  useEffect(() => {
    if (!isExpanded || !focusFirstRevealed.current) return;
    focusFirstRevealed.current = false;
    // The button is gone, so focus continues at the first vehicle it revealed.
    const first = gridRef.current?.querySelectorAll('article')[PHONE_INITIAL_VEHICLES];
    first?.querySelector<HTMLElement>('a[href], button')?.focus();
  }, [isExpanded]);

  return (
    <Surface
      as="section"
      tone={isPremium ? 'dark' : 'light'}
      aria-labelledby={id}
      className={cx(section.section, isPremium ? section.dark : kind === 'recommended' && section.subtle)}
    >
      <Container>
        <SectionHeading
          id={id}
          headingRef={headingRef}
          title={intl.formatMessage(title)}
          description={
            <>
              {intl.formatMessage(description)}{' '}
              {kind === 'latestArrivals' &&
                intl.formatMessage(m.pricesFor, { port: port === null ? 'none' : portName(port) })}
            </>
          }
          action={
            <ButtonLink variant="outline" size="sm" href="/?browse=all" endIcon={ArrowRight}>
              {intl.formatMessage(m.viewAll)}
            </ButtonLink>
          }
        />
        {status === 'error' || isRetrying ? (
          <ErrorState
            headingLevel={3}
            title={intl.formatMessage(m.errorTitle)}
            description={intl.formatMessage(m.errorDescription)}
            retryLabel={intl.formatMessage(m.retry)}
            retryingLabel={intl.formatMessage(m.retrying)}
            isRetrying={isRetrying}
            onRetry={retry}
          />
        ) : status === 'empty' ? (
          <EmptyState
            headingLevel={3}
            title={intl.formatMessage(m.emptyTitle)}
            description={intl.formatMessage(m.emptyDescription)}
            actions={
              <>
                <ButtonLink variant="secondary" href="/?browse=all">
                  {intl.formatMessage(m.browseAll)}
                </ButtonLink>
                <ButtonLink variant="outline" href={sourcingHref}>
                  {intl.formatMessage(sectionMessages.sourcingAction)}
                </ButtonLink>
              </>
            }
          />
        ) : (
          <div ref={gridRef} className={section.collection}>
            <ConnectedVehicleGrid
              labelledBy={id}
              vehicles={shownVehicles}
              isLoading={collection.status === 'loading'}
              layout={isPremium ? 'premium' : 'standard'}
              headingLevel={3}
            />
            {hiddenCount > 0 && (
              <Button
                variant="outline"
                endIcon={ChevronDown}
                fullWidth
                onPress={() => {
                  focusFirstRevealed.current = true;
                  setIsExpanded(true);
                }}
              >
                {intl.formatMessage(m.showMore, { count: hiddenCount })}
              </Button>
            )}
          </div>
        )}
      </Container>
    </Surface>
  );
}
