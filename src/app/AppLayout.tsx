import { useEffect, useRef } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { Outlet, useLocation } from 'react-router';

import { AnnouncementBar, CompareTraySlot, SiteFooter, SiteHeader } from '@/sections';
import { SkipLink } from '@/ui';

import styles from './AppLayout.module.css';

const messages = defineMessages({
  skipToContent: { id: 'app.skipToContent', defaultMessage: 'Skip to main content' },
});

const MAIN_ID = 'main-content';
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/** Focuses the element a hash names (a section heading or the search form), retrying while it renders. */
function focusHashTarget(id: string, attempts = 10) {
  const target = document.getElementById(id);
  if (target === null) {
    if (attempts > 0)
      requestAnimationFrame(() => {
        focusHashTarget(id, attempts - 1);
      });
    return;
  }
  const focusable = target.matches(FOCUSABLE) ? target : target.querySelector<HTMLElement>(FOCUSABLE);
  (focusable ?? target).focus();
}

/**
 * Page frame shared by every route: skip link, announcements, header, main,
 * footer and the compare tray. After a client-side navigation focus moves to
 * the main landmark, or to the element a hash link names, so keyboard and
 * screen reader users start at the new content.
 */
export function AppLayout() {
  const intl = useIntl();
  const { pathname, hash, key } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const previousKey = useRef(key);

  useEffect(() => {
    if (previousKey.current === key) return;
    previousKey.current = key;
    const pathChanged = previousPath.current !== pathname;
    previousPath.current = pathname;
    if (hash.length > 1) {
      focusHashTarget(decodeURIComponent(hash.slice(1)));
      return;
    }
    if (pathChanged) mainRef.current?.focus();
  }, [pathname, hash, key]);

  return (
    <div className={styles.frame}>
      <SkipLink targetId={MAIN_ID}>{intl.formatMessage(messages.skipToContent)}</SkipLink>
      <AnnouncementBar />
      <SiteHeader />
      <main id={MAIN_ID} ref={mainRef} tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <SiteFooter />
      <CompareTraySlot />
    </div>
  );
}
