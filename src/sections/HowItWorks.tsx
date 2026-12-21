import { ArrowRight } from 'lucide-react';
import { useIntl } from 'react-intl';

import { ButtonLink, Container } from '@/ui';

import styles from './HowItWorks.module.css';
import { infoHref } from './infoPages';
import { sectionMessages as m } from './messages';
import section from './section.module.css';
import { SectionHeading } from './SectionHeading';

const steps = [
  [m.how1Title, m.how1],
  [m.how2Title, m.how2],
  [m.how3Title, m.how3],
  [m.how4Title, m.how4],
  [m.how5Title, m.how5],
] as const;

/** The five-step buying journey, as an ordered list. */
export function HowItWorks() {
  const intl = useIntl();
  return (
    <section aria-labelledby="how-heading" className={section.section}>
      <Container>
        <SectionHeading
          id="how-heading"
          title={intl.formatMessage(m.howTitle)}
          action={
            <ButtonLink variant="outline" size="sm" href={infoHref('how-to-buy')} endIcon={ArrowRight}>
              {intl.formatMessage(m.howGuide)}
            </ButtonLink>
          }
        />
        <ol className={styles.steps}>
          {steps.map(([title, detail], index) => (
            <li key={title.id} className={styles.step}>
              <span className={styles.number} aria-hidden="true">
                {intl.formatNumber(index + 1)}
              </span>
              <h3 className={styles.title}>{intl.formatMessage(title)}</h3>
              <p className={styles.detail}>{intl.formatMessage(detail)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
