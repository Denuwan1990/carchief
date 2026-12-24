/** Frames to keep trying while results and images load and the page grows tall enough. */
const MAX_ATTEMPTS = 60;

/**
 * Puts the page at a place in every frame until its content has loaded. Vehicles that arrive above push the
 * rest down, and not every browser moves the page with them, or does it every time. Another position on a page
 * of the same height means that the visitor scrolls: the page is theirs from then on. Returns a way to stop.
 *
 * @param place Moves the page, and says whether it got there: a page can still be too short.
 */
export function keepInPlace(place: () => boolean): () => void {
  let attempts = 0;
  let frame = 0;
  let last: { readonly y: number; readonly height: number } | null = null;
  const step = () => {
    const height = document.documentElement.scrollHeight;
    if (last?.height === height && Math.abs(window.scrollY - last.y) > 1) return;
    const isReached = place();
    last = { y: window.scrollY, height };
    attempts += 1;
    if (isPageLoading() || (!isReached && attempts < MAX_ATTEMPTS)) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(frame);
  };
}

export const isPageLoading = () => document.querySelector('[aria-busy="true"]') !== null;
