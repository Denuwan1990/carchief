import { focusLandmark } from '@/ui';

import { isPageLoading, keepInPlace } from './keepInPlace';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

export interface FocusHashOptions {
  /** Keep the element in place while vehicles load. Not on Back or Forward, which return to an earlier position. */
  readonly keep: boolean;
}

/**
 * Focuses the element a hash names (a section heading or the search form), retrying while it renders. While
 * vehicles still load, it can also keep that element where it is on the screen, until the visitor scrolls,
 * presses something or moves the focus. Returns a way to stop.
 */
export function focusHashTarget(id: string, options: FocusHashOptions, attempts = 10): () => void {
  const target = document.getElementById(id);
  if (target === null) {
    if (attempts === 0) return () => undefined;
    let stop = () => {
      cancelAnimationFrame(frame);
    };
    const frame = requestAnimationFrame(() => {
      stop = focusHashTarget(id, options, attempts - 1);
    });
    return () => {
      stop();
    };
  }
  // The whole page, as in the address of the skip link: its first control can be at its end.
  if (target.tagName === 'MAIN') {
    focusLandmark(target, { preventScroll: true });
    return () => undefined;
  }
  const focusable =
    (target.matches(FOCUSABLE) ? null : target.querySelector<HTMLElement>(FOCUSABLE)) ?? target;
  if (!options.keep || !isPageLoading()) {
    focusable.focus();
    return () => undefined;
  }
  // The scroll of the focus itself can come late (WebKit), after vehicles have moved the element.
  focusable.focus({ preventScroll: true });
  if (document.activeElement !== focusable) return () => undefined;
  // The place a browser gives a section: Firefox goes there again when the page has loaded.
  target.scrollIntoView({ block: 'start' });
  const top = () => target.getBoundingClientRect().top;
  const place = top();
  const stopKeeping = keepInPlace(() => {
    window.scrollBy(0, top() - place);
    return true;
  });
  const visitor = new AbortController();
  const stop = () => {
    stopKeeping();
    visitor.abort();
  };
  // A scroll in the moment that vehicles arrive looks like the page growing, so listen to the visitor as well.
  for (const step of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
    document.addEventListener(step, stop, { capture: true, passive: true, signal: visitor.signal });
  const onFocus = (event: FocusEvent) => {
    // The same element again: the visitor comes back to this tab.
    if (event.target !== focusable) stop();
  };
  document.addEventListener('focusin', onFocus, { signal: visitor.signal });
  return stop;
}
