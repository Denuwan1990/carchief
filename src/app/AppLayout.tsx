import { useEffect, useRef } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { NavigationType, Outlet, useLocation, useNavigationType } from 'react-router';

import { focusResults } from '@/features/inventory-search';
import { AnnouncementBar, CompareTraySlot, SiteFooter, SiteHeader } from '@/sections';
import { focusLandmark, SkipLink } from '@/ui';

import styles from './AppLayout.module.css';
import { decodeFragment } from './decodeFragment';
import { ErrorBoundary } from './ErrorBoundary';
import { useScrollRestoration } from './useScrollRestoration';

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
 * footer and the compare tray. A page that fails is replaced inside the frame,
 * so the header, the footer and every link stay. It is the one place that decides where a
 * client-side navigation takes the view and focus:
 *
 * - a hash link: the element it names;
 * - Back and Forward: the earlier scroll position (useScrollRestoration), focus on main;
 * - a link to a search: the results heading;
 * - any other link, including one to the page already open: the top of the page, focus on main.
 *
 * Corrections of the address (a replaced entry on the same page) and the end
 * of a search on the homepage move nothing: the control that caused them does.
 */
export function AppLayout() {
  const intl = useIntl();
  const { pathname, search, hash, key } = useLocation();
  const navigationType = useNavigationType();
  useScrollRestoration();
  const mainRef = useRef<HTMLElement>(null);
  const previous = useRef({ pathname, search, key });

  useEffect(() => {
    const from = previous.current;
    if (from.key === key) return;
    previous.current = { pathname, search, key };
    const target = decodeFragment(hash);
    if (target !== null) {
      focusHashTarget(target);
      return;
    }
    const pathChanged = from.pathname !== pathname;
    if (navigationType === NavigationType.Pop) {
      if (pathChanged && mainRef.current) focusLandmark(mainRef.current, { preventScroll: true });
      return;
    }
    const isSameAddress = !pathChanged && from.search === search;
    // The router replaces the entry when a link opens the current address; any other replace is a correction.
    if (navigationType === NavigationType.Replace && !pathChanged && !isSameAddress) return;
    if (pathname === '/' && search !== '') {
      focusResults();
      return;
    }
    if (pathname === '/' && !pathChanged) return;
    window.scrollTo(0, 0);
    if (mainRef.current) focusLandmark(mainRef.current, { preventScroll: true });
  }, [pathname, search, hash, key, navigationType]);

  /** A page that works again removes the error page, and the focus with it. */
  const keepFocus = () => {
    if (document.activeElement === document.body && mainRef.current)
      focusLandmark(mainRef.current, { preventScroll: true });
  };

  return (
    <div className={styles.frame}>
      <SkipLink targetId={MAIN_ID}>{intl.formatMessage(messages.skipToContent)}</SkipLink>
      <AnnouncementBar />
      <SiteHeader />
      <main id={MAIN_ID} ref={mainRef} className={styles.main}>
        <ErrorBoundary variant="page" resetKey={key} onRecover={keepFocus}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <SiteFooter />
      <CompareTraySlot />
    </div>
  );
}
