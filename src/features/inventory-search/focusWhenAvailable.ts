/**
 * Focuses an element once it exists, for example a results heading that
 * renders after a navigation commits. Tries for a few animation frames.
 */
export function focusWhenAvailable(id: string, attempts = 10): void {
  const element = document.getElementById(id);
  if (element) {
    element.focus();
    return;
  }
  if (attempts > 0)
    requestAnimationFrame(() => {
      focusWhenAvailable(id, attempts - 1);
    });
}
