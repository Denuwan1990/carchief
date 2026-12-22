function whenAvailable(id: string, attempts: number, act: (element: HTMLElement) => void): void {
  const element = document.getElementById(id);
  if (element) {
    act(element);
    return;
  }
  if (attempts > 0)
    requestAnimationFrame(() => {
      whenAvailable(id, attempts - 1, act);
    });
}

/**
 * Focuses an element once it exists, for example a results heading that
 * renders after a navigation commits. Tries for a few animation frames.
 */
export function focusWhenAvailable(id: string, attempts = 10): void {
  whenAvailable(id, attempts, (element) => {
    element.focus();
  });
}

/** Id of the results heading, the target after every search. */
export const RESULTS_HEADING_ID = 'search-results-heading';

/**
 * Moves focus to the results heading and makes sure the results under it show.
 * A browser scrolls a focused element only just into view, which can leave the
 * heading on the last line of the screen with every result below it. The view
 * does not move when the heading is already in the upper half.
 */
export function focusResults(): void {
  whenAvailable(RESULTS_HEADING_ID, 10, (heading) => {
    heading.focus({ preventScroll: true });
    const { top } = heading.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight / 2) heading.scrollIntoView({ block: 'start' });
  });
}
