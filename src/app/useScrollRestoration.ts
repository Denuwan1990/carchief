import { useEffect, useLayoutEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

/** Scroll positions by history entry, kept in memory only (nothing is stored in the browser). */
const positions = new Map<string, number>();

/** Frames to keep trying while results and images load and the page grows tall enough. */
const MAX_ATTEMPTS = 60;

/**
 * Restores the scroll position when the visitor goes Back or Forward, after
 * client-side content has rendered, and keeps it until that content has loaded. New navigations (links, Search, page
 * links) are left alone: AppLayout decides where the view goes.
 */
export function useScrollRestoration(): void {
  const { key } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
  }, []);

  // Positions are recorded as the visitor scrolls, under the entry on screen. Reading scrollY when an entry is
  // left is too late: a shorter next page is already in the document and the browser has lowered the value.
  const currentKey = useRef(key);
  useLayoutEffect(() => {
    currentKey.current = key;
  }, [key]);
  useEffect(() => {
    const record = () => {
      positions.set(currentKey.current, window.scrollY);
    };
    window.addEventListener('scroll', record, { passive: true });
    return () => {
      window.removeEventListener('scroll', record);
    };
  }, []);

  const handledKey = useRef(key);
  useEffect(() => {
    // The first entry of a page load is not a return: leave the browser's own position (or hash target).
    if (handledKey.current === key) return undefined;
    handledKey.current = key;
    if (navigationType !== NavigationType.Pop) return undefined;
    // An entry without a recorded position was never scrolled.
    const target = positions.get(key) ?? 0;
    let attempts = 0;
    let frame = 0;
    let last: { readonly y: number; readonly height: number } | null = null;
    const restore = () => {
      const height = document.documentElement.scrollHeight;
      // Another position on a page of the same height: the visitor scrolls, so the page is theirs.
      if (last?.height === height && Math.abs(window.scrollY - last.y) > 1) return;
      window.scrollTo(0, target);
      last = { y: window.scrollY, height };
      attempts += 1;
      const isReached = Math.abs(last.y - target) <= 1;
      // Vehicles that arrive above the position push the content down, and the browser moves the page with it.
      const isLoading = document.querySelector('[aria-busy="true"]') !== null;
      if (isLoading || (!isReached && attempts < MAX_ATTEMPTS)) frame = requestAnimationFrame(restore);
    };
    frame = requestAnimationFrame(restore);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [key, navigationType]);
}
