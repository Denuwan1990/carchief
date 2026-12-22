/**
 * Moves focus to a landmark such as `<main>`, which takes focus only while it
 * holds it. A permanent `tabindex="-1"` would also let a mouse press inside
 * the landmark focus it: Safari does this for every button, because it does
 * not focus buttons on a press, and can scroll to the landmark before the
 * press ends, so the click is lost.
 */
export function focusLandmark(element: HTMLElement, options?: FocusOptions): void {
  element.setAttribute('tabindex', '-1');
  element.addEventListener(
    'blur',
    () => {
      element.removeAttribute('tabindex');
    },
    { once: true },
  );
  element.focus(options);
}
