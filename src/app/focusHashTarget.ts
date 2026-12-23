const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/** Focuses the element a hash names (a section heading or the search form), retrying while it renders. */
export function focusHashTarget(id: string, attempts = 10) {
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
