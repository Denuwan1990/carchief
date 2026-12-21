import { ArrowLeft } from 'lucide-react';
import { useIntl } from 'react-intl';

import { Alert, ButtonLink, Container } from '@/ui';

import { DocumentTitle } from './DocumentTitle';
import { infoMessageKey, type InfoSlug } from './infoPages';
import { infoMessages as m } from './messages';
import styles from './SimulatedInfo.module.css';

/**
 * Interim page for a journey that a later phase builds. It
 * says plainly that the feature is simulated and offers a way back, so no
 * header, card or footer link is a dead end.
 */
export function SimulatedInfo({ slug }: { readonly slug: InfoSlug }) {
  const intl = useIntl();
  const key = infoMessageKey(slug);
  const title = intl.formatMessage(m.title, { slug: key });
  return (
    <Container className={styles.page}>
      <DocumentTitle page={title} />
      <h1 className={styles.title}>{title}</h1>
      <Alert tone="info" title={intl.formatMessage(m.notAvailable)} headingLevel={2}>
        {intl.formatMessage(m.body, { slug: key })}
      </Alert>
      <div className={styles.actions}>
        <ButtonLink variant="secondary" href="/" startIcon={ArrowLeft}>
          {intl.formatMessage(m.backHome)}
        </ButtonLink>
        <ButtonLink variant="outline" href="/?browse=all">
          {intl.formatMessage(m.browse)}
        </ButtonLink>
      </div>
    </Container>
  );
}
