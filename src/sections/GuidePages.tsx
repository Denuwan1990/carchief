import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import { Alert, ButtonLink, Container } from '@/ui';

import { DocumentTitle } from './DocumentTitle';
import styles from './GuidePages.module.css';
import { guideHref, guideMessages as m, guides, guideSlugs, type GuideSlug } from './guides';
import { quoteHref, sourcingHref } from './infoPages';

/** /guides: the list of buying guides. */
export function GuideIndex() {
  const intl = useIntl();
  const title = intl.formatMessage(m.indexTitle);
  return (
    <Container className={styles.page}>
      <DocumentTitle page={title} />
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.intro}>{intl.formatMessage(m.indexIntro)}</p>
      </header>
      <ul className={styles.list} aria-label={title}>
        {guideSlugs.map((slug) => (
          <li key={slug}>
            <Link className={styles.card} to={guideHref(slug)}>
              <span className={styles.cardTitle}>{intl.formatMessage(guides[slug].title)}</span>
              <span className={styles.cardText}>{intl.formatMessage(guides[slug].intro)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}

/** /guides/:slug: one guide with a demonstration note and the two request journeys as next steps. */
export function GuideArticle({ slug }: { readonly slug: GuideSlug }) {
  const intl = useIntl();
  const guide = guides[slug];
  const title = intl.formatMessage(guide.title);
  return (
    <Container className={styles.page}>
      <DocumentTitle page={title} />
      <article className={styles.article}>
        <header className={styles.header}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.intro}>{intl.formatMessage(guide.intro)}</p>
        </header>
        <Alert tone="info">{intl.formatMessage(m.demoNote)}</Alert>
        {guide.sections.map(([heading, body]) => (
          <section key={heading.id} className={styles.section}>
            <h2 className={styles.sectionTitle}>{intl.formatMessage(heading)}</h2>
            <p>{intl.formatMessage(body)}</p>
          </section>
        ))}
        <section className={styles.next} aria-labelledby={`${slug}-next`}>
          <h2 id={`${slug}-next`} className={styles.sectionTitle}>
            {intl.formatMessage(m.nextTitle)}
          </h2>
          <div className={styles.actions}>
            <ButtonLink href={quoteHref} endIcon={ArrowRight}>
              {intl.formatMessage(m.quote)}
            </ButtonLink>
            <ButtonLink variant="outline" href={sourcingHref}>
              {intl.formatMessage(m.sourcing)}
            </ButtonLink>
            <ButtonLink variant="text" href="/guides" startIcon={ArrowLeft}>
              {intl.formatMessage(m.allGuides)}
            </ButtonLink>
          </div>
        </section>
      </article>
    </Container>
  );
}
