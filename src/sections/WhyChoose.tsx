import { ArrowRight } from 'lucide-react';
import { useIntl } from 'react-intl';

import { ButtonLink, Container, cx } from '@/ui';

import { infoHref } from './infoPages';
import { sectionMessages as m } from './messages';
import section from './section.module.css';
import { SectionHeading } from './SectionHeading';
import styles from './WhyChoose.module.css';

const reasons = [
  [m.why1Title, m.why1],
  [m.why2Title, m.why2],
  [m.why3Title, m.why3],
  [m.why4Title, m.why4],
  [m.why5Title, m.why5],
] as const;

/** Reasons to buy. Wording stays within what the demonstration can support: no unverified claims. */
export function WhyChoose() {
  const intl = useIntl();
  return (
    <section aria-labelledby="why-heading" className={cx(section.section, section.subtle)}>
      <Container>
        <SectionHeading
          id="why-heading"
          title={intl.formatMessage(m.whyTitle)}
          action={
            <ButtonLink variant="outline" size="sm" href={infoHref('price-includes')} endIcon={ArrowRight}>
              {intl.formatMessage(m.whyPrice)}
            </ButtonLink>
          }
        />
        <ul className={styles.list}>
          {reasons.map(([title, text]) => (
            <li key={title.id} className={styles.item}>
              <h3 className={styles.title}>{intl.formatMessage(title)}</h3>
              <p className={styles.text}>{intl.formatMessage(text)}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
