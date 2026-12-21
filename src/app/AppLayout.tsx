import { useEffect, useRef } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { Link, Outlet, useLocation } from 'react-router';

import { LanguageSelect } from '@/features/locale';

import styles from './AppLayout.module.css';

const BRAND_NAME = 'CarChief';

const messages = defineMessages({
  skipToContent: { id: 'app.skipToContent', defaultMessage: 'Skip to main content' },
  homeLink: { id: 'app.homeLink', defaultMessage: 'CarChief home' },
});

/**
 * Page frame shared by every route: skip link, banner and the main landmark.
 * After a client-side navigation, focus moves to the main landmark so
 * keyboard and screen reader users start at the new content.
 */
export function AppLayout() {
  const intl = useIntl();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <div className={styles.frame}>
      <a className={styles.skipLink} href="#main-content">
        {intl.formatMessage(messages.skipToContent)}
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.wordmark} to="/" aria-label={intl.formatMessage(messages.homeLink)}>
            <span translate="no">{BRAND_NAME}</span>
          </Link>
          <LanguageSelect />
        </div>
      </header>
      <main id="main-content" ref={mainRef} tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
