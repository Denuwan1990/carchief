import { defineMessages, useIntl } from 'react-intl';
import { Link } from 'react-router';

import styles from './FoundationPage.module.css';
import { PageTitle } from './PageTitle';

const messages = defineMessages({
  title: { id: 'notFound.title', defaultMessage: 'Page not found' },
  body: { id: 'notFound.body', defaultMessage: 'The page you asked for does not exist or has moved.' },
  home: { id: 'notFound.home', defaultMessage: 'Go to the home page' },
});

export function NotFoundPage() {
  const intl = useIntl();
  const title = intl.formatMessage(messages.title);
  return (
    <article className={styles.page}>
      <PageTitle page={title} />
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.intro}>{intl.formatMessage(messages.body)}</p>
      <p>
        <Link to="/">{intl.formatMessage(messages.home)}</Link>
      </p>
    </article>
  );
}
