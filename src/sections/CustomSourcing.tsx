import { Search } from 'lucide-react';
import { useIntl } from 'react-intl';

import { ButtonLink, Container, Icon } from '@/ui';

import styles from './CustomSourcing.module.css';
import { infoHref } from './infoPages';
import { sectionMessages as m } from './messages';

/** Custom sourcing banner: the guided path when the stock does not have the car. */
export function CustomSourcing() {
  const intl = useIntl();
  return (
    <section aria-labelledby="sourcing-heading" className={styles.section}>
      <Container>
        <div className={styles.banner}>
          <span className={styles.icon}>
            <Icon icon={Search} size={24} />
          </span>
          <div className={styles.text}>
            <h2 id="sourcing-heading" className={styles.title}>
              {intl.formatMessage(m.sourcingTitle)}
            </h2>
            <p className={styles.body}>{intl.formatMessage(m.sourcingBody)}</p>
          </div>
          <ButtonLink variant="secondary" href={infoHref('find-a-car')}>
            {intl.formatMessage(m.sourcingAction)}
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
