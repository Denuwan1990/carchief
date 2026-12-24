# Accessibility

Target: WCAG 2.2 level AA. This page lists what the foundation and the component library provide. Automated checks pass, but that does not prove conformance: each page still needs its own keyboard, screen-reader and zoom checks.

## In place

- **Document language and direction** are set from the interface language (`lang`, `dir="rtl"` for Arabic).
- **Skip link** is the first focus stop and moves focus to `<main>`. It sits above every other layer (`--cc-z-index-skip-link`).
- **Landmarks**: one `header` (banner), one `main`, one search form landmark, one `footer` (contentinfo); the comparison tray is a named region.
- **Route changes** update `document.title` (a search is named after its stock ID, make, model or body type, and a quote after its vehicle, only when the site knows them; free text from the address is never shown, and a stock ID that cannot be checked against a complete list is named when its form is right) and move focus to `<main>`, except on the first load. A link to a section (`/#how-heading`) moves focus to that section's heading, also on the first load; the address of the skip link (`#main-content`) moves it to `<main>`. While vehicles above it still load, the section stays in place until the visitor scrolls, presses something or moves the focus (`keepInPlace`), because not every browser moves the page with content that arrives above. `<main>` is focusable only while it holds focus (`focusLandmark`), so a mouse press inside the page never moves focus to it. A permanent `tabindex="-1"` made Safari's engine jump the page and lose the click.
- **Search results**: submitting moves focus to the results heading; the count, an exact stock ID match and corrected links are announced through always-present status regions. A result of zero always offers a next step.
- **Rotating content**: the announcement bar and the hero have visible pause controls, rotate one item at a time, keep hidden slides inert, and do not rotate under reduced motion. The rotating text is not a live region.
- **Fixed comparison tray**: it registers with the sticky-inset registry, so a focused control is scrolled clear of it and the end of the page stays reachable (WCAG 2.4.11). A Playwright matrix checks this with 1, 2 and 3 compared vehicles at five viewports, forward and reverse Tab, in English and Arabic, in Chromium, Firefox and WebKit.
- **Toasts and focus**: the toast list registers as an overlay, so a control that gains focus, or already has it when a toast appears, is scrolled clear of the toasts (WCAG 2.4.11). A Playwright test walks the phone layout with the keyboard to check it.
- **Clear all with Undo**: focus moves to Undo (named "Undo, restore the comparison"), and after Undo it returns to the restored tray. Closing a comparison that was emptied in its dialog does the same, on every page (WCAG 2.4.3).
- **Browser Back**: Back and Forward close an open preview, the More filters drawer, the phone menu and the header panels, so nothing stays open over another page. Focus returns to the control that opened the layer; when that control is gone, or is gone a moment later because results arrive slowly, focus goes to `<main>`. Focus that is still valid is never moved (WCAG 2.4.3).
- **Removing a saved vehicle**: focus goes to the title of the next vehicle in the list, else the one before it, else the title of the panel (WCAG 2.4.3).
- **Messages beside a dialog**: opening the phone menu clears passing messages. A message that waits for the visitor (an error, or one with Undo) stays, and its buttons work by mouse and touch while a dialog is open. Tab stays inside the dialog, so a keyboard user closes the dialog first and then reaches the message. Drawers and phone dialogs end above any message, so it covers none of their controls (WCAG 2.4.11). Tested down to 568 by 320 px with the comparison tray: the message then stands at the screen edge and not above the covered tray, and the whole dialog scrolls when there is little height.
- **Preview over another layer**: a preview opened from the comparison or the saved list keeps focus inside, Escape closes one layer at a time, and focus returns to the title that opened it.
- **Show more**: on phones the collection reveals the remaining vehicles in place and moves focus to the first new card; nothing scrolls unexpectedly.
- **Header labels**: from 48em Saved and Help show short text beside their icons; below 80em the destination has its own full-width bar, so long French labels wrap instead of overflowing. Checked at 320 to 1280 in English, French and Arabic.
- **Disclosure panels** (header menus, destination, language and currency) return focus to their button when closed with Escape, with Back, or with a control inside such as Done.
- **Focus indicator**: `:focus-visible` draws a 3px ring with a 2px light gap, using token colours that reach at least 3:1. In forced-colours mode it uses the system `Highlight` colour.
- **Reduced motion**: under `prefers-reduced-motion: reduce`, or with `data-cc-motion="reduce"` on `html`, animations and transitions are effectively removed and smooth scrolling is turned off.
- **Reflow and zoom**: no viewport zoom restriction, layout tested at 320 CSS pixels without horizontal scrolling (WCAG 1.4.10), and font sizes in `rem`. See [Larger text](#larger-text) for text size on its own.
- **Text**: `overflow-wrap: break-word` on body text, balanced headings.
- **Contrast**: unit tests check 16 text pairs at 4.5:1 or more and 5 non-text pairs at 3:1 or more, using the token values.
- **Status messages**: the language fallback notice uses an always-present `role="status"` region, so updates are announced.
- **Error boundary**: a page that fails is replaced inside `<main>`, so the header, the footer and the skip link stay. Focus goes to the error heading, or to `<main>` after a link, and to `<main>` when the page works again. There is no alert role as well, because the text would be read twice.
- **Quote and sourcing forms**: visible labels, `autocomplete` on name, email, phone country code and phone number (WCAG 1.3.5); a failed submit focuses an error summary that links to each field; a failed send keeps every value and says beside the send button what happened and what can help; fields the service refused are named in the error summary, which takes focus; the send button stays focusable and busy while sending and ignores a second press; the confirmation heading takes focus. Alert headings are h2, to fit the page outline.
- **Vehicle preview**: the card title is a button named with the title, stock ID and "view details"; the dialog is named by the title and returns focus to it on close.
- **Pagination**: a named `nav` of real links with `aria-current="page"`; decorative gaps are hidden from assistive technology.
- **Utility**: `.cc-visually-hidden` hides content visually but keeps it for assistive technology, and it reveals focusable content on focus.

## In the component library

- **Names**: every icon-only button requires `label`. Save, compare and notify buttons on a vehicle card include the vehicle title and stock ID, so two vehicles with the same name stay distinguishable.
- **Toggle state**: save and compare buttons expose `aria-pressed`. State is never shown by colour alone: the heart fills, and Compare swaps its plus icon for a check. The visible labels stay the same.
- **Unavailable submit buttons**: an unavailable or pending `Button` submits nothing by pointer or keyboard. A form with one text field submits on Enter without any button, so its handler checks the same condition (see [components.md](components.md#buttons-in-forms)).
- **Unavailable actions stay discoverable**: when the comparison is full, Compare on the other cards becomes unavailable. It stays focusable, is exposed with `aria-disabled="true"`, ignores presses, uses the disabled colours and a no-entry icon, and its description explains the limit. The message is not repeated visually on every card; the comparison tray (homepage phase) shows it once. A vehicle already compared can always be removed. `Button` offers this as `isUnavailable`.
- **Pending actions**: a pending `Button` keeps focus, ignores presses, and adds the progress label to its name (for example "Send request Sending"). The library owns this state instead of using React Aria's `isPending`, whose live region keeps an unnamed image for some seconds after the button is removed.
- **Failed loads**: the message is an alert and its Try again button stays in place, busy, while the retry runs. When the retry works the button goes, and focus moves to the heading of the search results or the collection, the list, the tray, the dialog or the page heading, never to the top of the page. When the retry fails too, the message is written again, so it can be announced again.
- **Forms**: labels, descriptions and errors are linked with `aria-describedby`; required fields, including every radio of a required `RadioGroup`, use the native `required` attribute plus a visible marker and optional hidden text ("required"); `ErrorSummary` takes focus after a failed submit and links to each field.
- **Dialogs**: React Aria moves focus into the dialog, keeps Tab inside it, closes on Escape (unless not dismissable), returns focus to the trigger and hides the background from assistive technology, for both the modal and the drawer. The backdrop blocks pointer use of the page behind.
- **Prices**: a discounted price reads as "Previous price" with the struck-through amount, then the current price, then the saving. Strike-through is not the only signal.
- **Images**: vehicle photos need meaningful `alt` text. A missing or broken photo shows a labelled, neutral placeholder and keeps the card's layout. On vehicle cards the placeholder text ("Photo not available") is exposed to assistive technology, because a vehicle photo is never decorative. `ImageWithFallback` with `alt=""` (a decorative image) still hides its placeholder.
- **Representative photographs**: when the data does not say that a photograph shows the listed vehicle, the `alt` text gives the make, model, colour and view, and says "Representative photo". The visible "Representative photo" label on a card is hidden from assistive technology because the `alt` text already says it. The hero ship photograph is decorative (`alt=""`); its visible label stays readable as text.
- **Drafts**: the note about a restored draft comes before the form in reading order. Clear draft keeps focus on its button after closing or clearing, and the result is announced.
- **Images of information**: the shipping route map is one named image. The origin, the ports and the chosen port are also available as text and in the port selector, so nothing depends on the drawing, its colours or geography.
- **Dark surfaces**: on `Surface tone="dark"`, text, links and the focus ring switch to the inverse token colours. Seven components do not support a dark surface yet and four support it in part; the application does not use them there. The [table in components.md](components.md#dark-surfaces) names them.
- **Status messages**: loading lists announce "Loading vehicles" through an always-present status element.
- **Right-to-left and reflow**: every component has an Arabic story and a 320 px story, and both pass axe. A test checks that they exist, and each story checks that it was really drawn at the width it names.

## Larger text

WCAG 1.4.4 asks for text up to 200% without loss of content or function. `tests/e2e/larger-text.spec.ts` sets the default font size to 32 px, twice the usual 16 px, and `larger-text-24.spec.ts` to 24 px. At 320, 360 and 390 px, in English, French and Arabic, on three browser engines, they check that:

- six pages do not scroll sideways and no text or field leaves the screen;
- every header control has a name, is at least 44 px (the wordmark is a text link of at least 24 px) and is not covered;
- the Saved and Ship to panels, the menu and the vehicle preview fit the screen.

What gives way: when the wordmark and the header controls do not fit one line, the controls take a second one and keep their size. Long headings, buttons, menu links and, in a very narrow card, long model names wrap; a word wider than the screen breaks. The language field goes under its label, and the vehicle panel of the quote page puts its text under the photo. At the usual font size nothing changes.

The comparison table still scrolls sideways inside its own region, which the keyboard can reach: a table with two directions is an exception of WCAG 1.4.10. The comparison tray stays at the bottom and takes about half of a small screen at 32 px.

This is a stand-in, not the real thing. It changes the size that `rem` follows, as the font setting of a desktop browser does. In WebKit only the size of the root element changes, not the media queries. It does not change what browser zoom, or the text size setting of a phone, does.

## Lint rules

`eslint-plugin-jsx-a11y-x` (strict) runs on all components and stories. Focusable scroll regions (`role="region"` with `tabIndex={0}`) are allowed on purpose, so keyboard users can scroll them.

## Automated checks

See [testing.md](testing.md). They catch only part of WCAG.

## Not yet checked by hand

The homepage and the journeys have had keyboard walks, axe scans in the browser at several widths in English and Arabic, and the automated checks above. No screen reader (VoiceOver, NVDA, JAWS, TalkBack), Windows High Contrast, real 200% and 400% browser zoom (only a small-viewport proxy), or speech-input testing has been done yet.
