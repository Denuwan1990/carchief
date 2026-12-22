import { ArrowLeft } from 'lucide-react';
import { useIntl } from 'react-intl';

import { Alert, ButtonLink, Container } from '@/ui';

import { DocumentTitle } from './DocumentTitle';
import styles from './ImageCredits.module.css';
import { imageCreditMessages as m, infoMessages } from './messages';

/** One photograph. The app passes the records in, so this layer does not depend on the data layer. */
export interface CreditedImage {
  readonly id: string;
  readonly subject: string;
  readonly originalTitle: string;
  readonly author: string;
  readonly sourceUrl: string;
  readonly licence: string;
  readonly licenceUrl: string;
  readonly changes: readonly string[];
}

/** /info/image-credits: author, source, licence and changes of every photograph. */
export function ImageCredits({ credits }: { readonly credits: readonly CreditedImage[] }) {
  const intl = useIntl();
  const title = intl.formatMessage(infoMessages.title, { slug: 'imageCredits' });
  return (
    <Container className={styles.page}>
      <DocumentTitle page={title} />
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p>{intl.formatMessage(m.intro)}</p>
      </header>
      <Alert tone="info">{intl.formatMessage(m.representative)}</Alert>
      <ul className={styles.list} aria-label={intl.formatMessage(m.listLabel)}>
        {credits.map((credit) => (
          <li key={credit.id} className={styles.credit}>
            <h2 className={styles.subject}>
              <bdi>{credit.subject}</bdi>
            </h2>
            <dl className={styles.facts}>
              <div>
                <dt>{intl.formatMessage(m.original)}</dt>
                <dd>
                  <a href={credit.sourceUrl} target="_blank" rel="noreferrer">
                    <bdi>{credit.originalTitle}</bdi>
                  </a>
                </dd>
              </div>
              <div>
                <dt>{intl.formatMessage(m.author)}</dt>
                <dd>
                  <bdi>{credit.author}</bdi>
                </dd>
              </div>
              <div>
                <dt>{intl.formatMessage(m.licence)}</dt>
                <dd>
                  <a href={credit.licenceUrl} target="_blank" rel="license noreferrer">
                    <bdi>{credit.licence}</bdi>
                  </a>
                </dd>
              </div>
              <div>
                <dt>{intl.formatMessage(m.changes)}</dt>
                <dd>
                  {intl.formatList(
                    credit.changes.map((change) => intl.formatMessage(m.change, { change })),
                    { type: 'unit' },
                  )}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <section className={styles.notes} aria-labelledby="image-credit-notes">
        <h2 id="image-credit-notes" className={styles.subject}>
          {intl.formatMessage(m.notesTitle)}
        </h2>
        <p>{intl.formatMessage(m.licenceScope)}</p>
        <p>{intl.formatMessage(m.noEndorsement)}</p>
        <p>{intl.formatMessage(m.generated)}</p>
        <p>{intl.formatMessage(m.drawings)}</p>
      </section>
      <div>
        <ButtonLink variant="secondary" href="/" startIcon={ArrowLeft}>
          {intl.formatMessage(infoMessages.backHome)}
        </ButtonLink>
      </div>
    </Container>
  );
}
