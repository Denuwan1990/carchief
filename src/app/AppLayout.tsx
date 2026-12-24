import { useCallback, useEffect, useRef } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { NavigationType, Outlet, useLocation, useNavigationType } from 'react-router';

import { focusResults } from '@/features/inventory-search';
import { AnnouncementBar, CompareTraySlot, SiteFooter, SiteHeader } from '@/sections';
import { focusLandmark, SkipLink } from '@/ui';

import styles from './AppLayout.module.css';
import { decodeFragment } from './decodeFragment';
import { ErrorBoundary } from './ErrorBoundary';
import { focusHashTarget } from './focusHashTarget';
import { useScrollRestoration } from './useScrollRestoration';

const messages = defineMessages({
  skipToContent: { id: 'app.skipToContent', defaultMessage: 'Skip to main content' },
});

const MAIN_ID = 'main-content';

/**
 * Page frame shared by every route: skip link, announcements, header, main,
 * footer and the compare tray. A page that fails is replaced inside the frame,
 * so the header, the footer and every link stay. It is the one place that decides where a
 * client-side navigation takes the view and focus:
 *
 * - a hash link: the element it names;
 * - Back and Forward: the earlier scroll position (useScrollRestoration), focus on main for
 *   another page; on the same page focus stays, or moves to main when its element is gone;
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

  /**
   * Focus falls to the body when its element goes, for example a result that Back removes,
   * or the error page when a page works again. Focus on a real control is never moved.
   */
  const keepFocus = useCallback(() => {
    if (document.activeElement === document.body && mainRef.current)
      focusLandmark(mainRef.current, { preventScroll: true });
  }, []);

  useEffect(() => {
    const from = previous.current;
    if (from.key === key) return undefined;
    previous.current = { pathname, search, key };
    const target = decodeFragment(hash);
    if (target !== null) return focusHashTarget(target, { keep: navigationType !== NavigationType.Pop });
    const pathChanged = from.pathname !== pathname;
    if (navigationType === NavigationType.Pop) {
      if (pathChanged) {
        if (mainRef.current) focusLandmark(mainRef.current, { preventScroll: true });
        return undefined;
      }
      const main = mainRef.current;
      let frame = 0;
      let held: Element | null = null;
      const visitor = new AbortController();
      // A slow search leaves the old results for a moment: the focus can still go with them.
      const changes = new MutationObserver(() => {
        if (held?.isConnected !== false) return;
        stop();
        frame = requestAnimationFrame(keepFocus);
      });
      const stop = () => {
        changes.disconnect();
        visitor.abort();
      };
      const hold = () => {
        keepFocus();
        held = document.activeElement;
        if (!main?.contains(held)) return;
        changes.observe(main, { childList: true, subtree: true });
        // Only until the visitor moves on: after that, where focus goes is their choice.
        for (const step of ['focusin', 'pointerdown'])
          document.addEventListener(step, stop, { capture: true, signal: visitor.signal });
      };
      // A dialog that Back closed gives its focus back in the frame after it goes. That comes first.
      frame = requestAnimationFrame(() => {
        if (document.activeElement === document.body) frame = requestAnimationFrame(hold);
        else hold();
      });
      return () => {
        cancelAnimationFrame(frame);
        stop();
      };
    }
    const isSameAddress = !pathChanged && from.search === search;
    // The router replaces the entry when a link opens the current address; any other replace is a correction.
    if (navigationType === NavigationType.Replace && !pathChanged && !isSameAddress) return undefined;
    if (pathname === '/' && search !== '') {
      focusResults();
      return undefined;
    }
    if (pathname === '/' && !pathChanged) return undefined;
    window.scrollTo(0, 0);
    if (mainRef.current) focusLandmark(mainRef.current, { preventScroll: true });
    return undefined;
  }, [pathname, search, hash, key, navigationType, keepFocus]);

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
