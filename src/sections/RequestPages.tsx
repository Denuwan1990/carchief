import { useRef } from 'react';
import { useIntl } from 'react-intl';

import { parseSourcingPrefill, QuoteJourney, SourcingForm } from '@/features/enquiries';
import { Container } from '@/ui';

import { DocumentTitle } from './DocumentTitle';
import { requestPageMessages as m } from './messages';
import styles from './RequestPages.module.css';

/** /quote and /quote?stock=…: vehicle or general quotation. */
export function QuoteRequestPage({ stock }: { readonly stock: string | null }) {
  const intl = useIntl();
  const title = intl.formatMessage(m.quoteTitle);
  /** Names the vehicle once it is found, never the text of the address. */
  const tabTitle = (vehicle: { readonly stockId: string } | null) => (
    <DocumentTitle
      page={vehicle === null ? title : intl.formatMessage(m.quoteTitleVehicle, { stockId: vehicle.stockId })}
    />
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  return (
    <Container className={styles.page}>
      <header className={styles.header}>
        <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
          {title}
        </h1>
        <p className={styles.intro}>
          {intl.formatMessage(stock === null ? m.quoteIntroGeneral : m.quoteIntroVehicle)}
        </p>
      </header>
      <QuoteJourney stock={stock} headingRef={headingRef} renderTitle={tabTitle} />
    </Container>
  );
}

/** /find-a-car: the guided sourcing request. */
export function SourcingRequestPage({ search }: { readonly search: URLSearchParams }) {
  const intl = useIntl();
  const title = intl.formatMessage(m.sourcingTitle);
  return (
    <Container className={styles.page}>
      <DocumentTitle page={title} />
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.intro}>{intl.formatMessage(m.sourcingIntro)}</p>
      </header>
      {/* Keyed by the address: another prefilled link starts its own form. */}
      <SourcingForm key={search.toString()} prefill={parseSourcingPrefill(search)} />
    </Container>
  );
}
