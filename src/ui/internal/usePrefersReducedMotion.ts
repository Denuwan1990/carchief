import { useSyncExternalStore } from 'react';

import { useMediaQuery } from './useMediaQuery';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const noop = () => undefined;

/** Follows the `data-cc-motion` attribute that Storybook and tests use to preview reduced motion. */
function subscribeToMotionAttribute(onChange: () => void): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return noop;
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-cc-motion'] });
  return () => {
    observer.disconnect();
  };
}

function isMotionAttributeReduced(): boolean {
  return document.documentElement.dataset.ccMotion === 'reduce';
}

/**
 * True when the visitor's system asks for reduced motion, or when the root
 * element carries `data-cc-motion="reduce"` (the same switch the global
 * stylesheet honours). Use it to stop automatic movement such as carousels.
 */
export function usePrefersReducedMotion(): boolean {
  const systemPrefersReduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const previewPrefersReduced = useSyncExternalStore(
    subscribeToMotionAttribute,
    isMotionAttributeReduced,
    () => false,
  );
  return systemPrefersReduced || previewPrefersReduced;
}
