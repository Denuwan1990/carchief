import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import { Container } from '@/ui';

import styles from './AboutLinks.module.css';
import { infoHref, type InfoSlug } from './infoPages';
import { sectionMessages as m } from './messages';
import section from './section.module.css';

const links: readonly (readonly [InfoSlug, typeof m.aboutStory])[] = [
  ['story', m.aboutStory],
  ['figures', m.aboutFigures],
  ['stories', m.aboutStories],
  ['guides', m.aboutGuides],
];

/** About links: ordinary links to the interim simulated pages. */
export function AboutLinks() {
  const intl = useIntl();
  return (
    <section aria-labelledby="about-heading" className={section.section}>
      <Container>
        <h2 id="about-heading" className={styles.title}>
          {intl.formatMessage(m.aboutTitle)}
        </h2>
        <ul className={styles.list}>
          {links.map(([slug, label]) => (
            <li key={slug}>
              <Link className={styles.link} to={infoHref(slug)}>
                {intl.formatMessage(label)}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
