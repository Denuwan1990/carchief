import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import { Container } from '@/ui';

import styles from './AboutLinks.module.css';
import { infoHref } from './infoPages';
import { sectionMessages as m } from './messages';
import section from './section.module.css';

const links: readonly (readonly [string, typeof m.aboutStory])[] = [
  [infoHref('story'), m.aboutStory],
  [infoHref('figures'), m.aboutFigures],
  [infoHref('stories'), m.aboutStories],
  ['/guides', m.aboutGuides],
];

/** About links: ordinary links to the guides and to interim simulated pages. */
export function AboutLinks() {
  const intl = useIntl();
  return (
    <section aria-labelledby="about-heading" className={section.section}>
      <Container>
        <h2 id="about-heading" className={styles.title}>
          {intl.formatMessage(m.aboutTitle)}
        </h2>
        <ul className={styles.list}>
          {links.map(([href, label]) => (
            <li key={href}>
              <Link className={styles.link} to={href}>
                {intl.formatMessage(label)}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
