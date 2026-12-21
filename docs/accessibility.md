# Accessibility

Target: WCAG 2.2 level AA. This page lists what the foundation and the component library provide. Automated checks pass, but that does not prove conformance: each page still needs its own keyboard, screen-reader and zoom checks.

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

## In the component library

- **Names**: every icon-only button requires `label`. Save, compare and notify buttons on a vehicle card include the vehicle title and stock ID, so two vehicles with the same name stay distinguishable.
- **Toggle state**: save and compare buttons expose `aria-pressed`. State is never shown by colour alone: the heart fills, and Compare swaps its plus icon for a check. The visible labels stay the same.
- **Unavailable actions stay discoverable**: when the comparison is full, Compare on the other cards becomes unavailable. It stays focusable, is exposed with `aria-disabled="true"`, ignores presses, uses the disabled colours and a no-entry icon, and its description explains the limit. The message is not repeated visually on every card; the comparison tray (homepage phase) shows it once. A vehicle already compared can always be removed. `Button` offers this as `isUnavailable`.
- **Pending actions**: a pending `Button` keeps focus, ignores presses, and adds the progress label to its name (for example "Send request Sending").
- **Forms**: labels, descriptions and errors are linked with `aria-describedby`; required fields use the native `required` attribute plus a visible marker and optional hidden text ("required"); `ErrorSummary` takes focus after a failed submit and links to each field.
- **Dialogs**: React Aria moves focus into the dialog, keeps Tab inside it, closes on Escape (unless not dismissable), returns focus to the trigger and hides the background from assistive technology, for both the modal and the drawer. The backdrop blocks pointer use of the page behind.
- **Prices**: a discounted price reads as "Previous price" with the struck-through amount, then the current price, then the saving. Strike-through is not the only signal.
- **Images**: vehicle photos need meaningful `alt` text. A missing or broken photo shows a labelled, neutral placeholder and keeps the card's layout. On vehicle cards the placeholder text ("Photo not available") is exposed to assistive technology, because a vehicle photo is never decorative. `ImageWithFallback` with `alt=""` (a decorative image) still hides its placeholder.
- **Dark surfaces**: on `Surface tone="dark"`, text, links and the focus ring switch to the inverse token colours.
- **Status messages**: loading lists announce "Loading vehicles" through an always-present status element.
- **Right-to-left and reflow**: every component has an Arabic story and a 320 px story, and both pass axe.

## Known limitation

React Aria's pending `Button` announces its state through a live region node that refers to the button. If the button is removed while pending, that node has no name for up to 7 seconds and axe reports `role-img-alt`. The library's retry pattern avoids this by switching to the loading list instead of removing a pending button. Forms built later must do the same. In Storybook, a `beforeEach` in `.storybook/preview.tsx` clears these announcer messages between stories, so stories do not depend on their order; each story's own page is still checked by axe.

## Lint rules

`eslint-plugin-jsx-a11y-x` (strict) runs on all components and stories. Focusable scroll regions (`role="region"` with `tabIndex={0}`) are allowed on purpose, so keyboard users can scroll them.

## Automated checks

See [testing.md](testing.md). They catch only part of WCAG.

## Not yet checked by hand

No screen reader (VoiceOver, NVDA, JAWS, TalkBack), Windows High Contrast, 200% and 400% browser zoom, or speech-input testing has been done on the component library yet. These checks belong to the homepage phase, on real pages.
