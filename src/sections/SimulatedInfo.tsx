import { ArrowLeft } from 'lucide-react';
import { useIntl } from 'react-intl';

import { useEnquiryServices } from '@/features/enquiries';
import { Alert, ButtonLink, Container } from '@/ui';

import { DocumentTitle } from './DocumentTitle';
import { infoMessageKey, type InfoSlug } from './infoPages';
import { infoMessages as m } from './messages';
import styles from './SimulatedInfo.module.css';

/**
 * What happens to personal data depends on where a request goes. The live
 * service needs its own approved text, so here it gets no statement at all
 * instead of one that would be untrue.
 */
const privacyBody = { local: 'privacy', testSystem: 'privacyTestSystem', live: 'other' } as const;

/**
 * Interim page for a journey that a later phase builds. It
 * says plainly that the feature is simulated and offers a way back, so no
 * header, card or footer link is a dead end.
 */
export function SimulatedInfo({ slug }: { readonly slug: InfoSlug }) {
  const intl = useIntl();
  const { requestMode } = useEnquiryServices();
  const key = infoMessageKey(slug);
  const title = intl.formatMessage(m.title, { slug: key });
  return (
    <Container className={styles.page}>
      <DocumentTitle page={title} />
      <h1 className={styles.title}>{title}</h1>
      <Alert tone="info" title={intl.formatMessage(m.notAvailable)} headingLevel={2}>
        {intl.formatMessage(m.body, { slug: slug === 'privacy' ? privacyBody[requestMode] : key })}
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
