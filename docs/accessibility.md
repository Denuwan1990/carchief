# Accessibility foundation

Target: WCAG 2.2 level AA. This page lists what the foundation provides. Each feature still needs its own keyboard, screen-reader and zoom checks.

## In place

- **Document language and direction** are set from the interface language (`lang`, `dir="rtl"` for Arabic).
- **Skip link** is the first focus stop and moves focus to `<main>`. It sits above every other layer (`--cc-z-index-skip-link`).
- **Landmarks**: one `header` (banner) and one `main`.
- **Route changes** update `document.title` and move focus to `<main>`, except on the first load.
- **Focus indicator**: `:focus-visible` draws a 3px ring with a 2px light gap, using token colours that reach at least 3:1. In forced-colours mode it uses the system `Highlight` colour.
- **Reduced motion**: under `prefers-reduced-motion: reduce`, or with `data-cc-motion="reduce"` on `html`, animations and transitions are effectively removed and smooth scrolling is turned off.
- **Reflow and zoom**: no viewport zoom restriction, layout tested at 320 CSS pixels without horizontal scrolling, and font sizes in `rem`.
- **Text**: `overflow-wrap: break-word` on body text, balanced headings.
- **Contrast**: unit tests check 16 text pairs at 4.5:1 or more and 5 non-text pairs at 3:1 or more, using the token values.
- **Status messages**: the language fallback notice uses an always-present `role="status"` region, so updates are announced.
- **Error boundary** fallback has a heading and a reload button.
- **Utility**: `.cc-visually-hidden` hides content visually but keeps it for assistive technology, and it reveals focusable content on focus.

## Lint rules

`eslint-plugin-jsx-a11y-x` (strict) runs on all components and stories. Focusable scroll regions (`role="region"` with `tabIndex={0}`) are allowed on purpose, so keyboard users can scroll them.

## Automated checks

See [testing.md](testing.md). They catch only part of WCAG.
