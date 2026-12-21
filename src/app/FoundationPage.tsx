import { defineMessages, useIntl, type NoMessageValues } from 'react-intl';

import { useLanguage } from '@/features/locale';

import styles from './FoundationPage.module.css';
import { PageTitle } from './PageTitle';

/** Primary demonstration stock reference. Stock IDs are never translated. */
const SAMPLE_STOCK_ID = 'STK165047';
const SAMPLE_PRICE_USD = 24500;

type Values = NoMessageValues;

const messages = defineMessages<{
  title: Values;
  intro: Values;
  localeHeading: Values;
  language: Values;
  direction: Values;
  directionValue: { direction: string };
  price: Values;
  stock: Values;
}>({
  title: { id: 'foundation.title', defaultMessage: 'Engineering foundation' },
  intro: {
    id: 'foundation.intro',
    defaultMessage:
      'This is the development shell of the CarChief website. It confirms that design tokens, fonts, localisation and routing work. The homepage is built in a later phase.',
  },
  localeHeading: { id: 'foundation.localeHeading', defaultMessage: 'Locale check' },
  language: { id: 'foundation.language', defaultMessage: 'Interface language' },
  direction: { id: 'foundation.direction', defaultMessage: 'Text direction' },
  directionValue: {
    id: 'foundation.directionValue',
    defaultMessage: '{direction, select, rtl {Right to left} other {Left to right}}',
  },
  price: { id: 'foundation.samplePrice', defaultMessage: 'Example price' },
  stock: { id: 'foundation.sampleStock', defaultMessage: 'Example stock ID' },
});

/** Temporary route content for the engineering foundation. The homepage replaces it later. */
export function FoundationPage() {
  const intl = useIntl();
  const { contentLanguage, direction } = useLanguage();
  const title = intl.formatMessage(messages.title);

  return (
    <article className={styles.page}>
      <PageTitle page={title} />
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.intro}>{intl.formatMessage(messages.intro)}</p>
      <section className={styles.section} aria-labelledby="locale-check">
        <h2 id="locale-check" className={styles.sectionTitle}>
          {intl.formatMessage(messages.localeHeading)}
        </h2>
        <dl className={styles.facts}>
          <dt>{intl.formatMessage(messages.language)}</dt>
          <dd>{intl.formatDisplayName(contentLanguage, { type: 'language' }) ?? contentLanguage}</dd>
          <dt>{intl.formatMessage(messages.direction)}</dt>
          <dd>{intl.formatMessage(messages.directionValue, { direction })}</dd>
          <dt>{intl.formatMessage(messages.price)}</dt>
          <dd className={styles.price}>
            {intl.formatNumber(SAMPLE_PRICE_USD, {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 0,
            })}
          </dd>
          <dt>{intl.formatMessage(messages.stock)}</dt>
          <dd>
            <bdi className={styles.stockId} dir="ltr" translate="no">
              {SAMPLE_STOCK_ID}
            </bdi>
          </dd>
        </dl>
      </section>
    </article>
  );
}
