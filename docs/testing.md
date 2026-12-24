# Testing

| Level              | Tool                                                                                            | Location                                      | Command                                 |
| ------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------- |
| Unit and component | Vitest, jsdom, Testing Library, user-event, jest-dom                                            | `src/**/*.test.{ts,tsx}`                      | `npm test`                              |
| Tooling            | Vitest (Node)                                                                                   | `scripts/**/*.test.ts`, `tests/architecture/` | `npm test`                              |
| API                | Vitest (Node), real local connections, Ajv                                                      | `tests/integration/`, `tests/contract/`       | `npm run test:api` (also in `npm test`) |
| Stories            | Vitest browser mode (Chromium via Playwright) with the Storybook plugin and axe                 | `src/**/*.stories.tsx`                        | `npm run test:stories`                  |
| End to end         | Playwright on Chromium, Firefox, WebKit and a 390px phone viewport, with `@axe-core/playwright` | `tests/e2e/`                                  | `npm run test:e2e`                      |
| End to end, HTTP   | The same browsers and tests against the mock API, plus service failures                         | `tests/e2e/`, `tests/e2e-http/`               | `npm run test:e2e:http`                 |
| Coverage           | V8                                                                                              | `coverage/`                                   | `npm run test:coverage`                 |

## Conventions

- Render components with `renderWithProviders` from `@/test/render`. It wraps the locale and currency providers and a memory router, and it takes `language`, `currency` and `route` options. Its `rerender` keeps the same providers, so state survives a re-render.
- Query by role and accessible name. Use `user-event` for interaction.
- Test behaviour a user or developer depends on, not implementation details.
- Every end-to-end test fails on a console error, an uncaught page error, a violation of the content security policy or any request to another origin (`tests/e2e/fixtures.ts`).

## Kinds of tests in the library

- **Domain rules** (`src/domain`): table-driven, one row per case, including boundaries and invalid input.
- **Fixtures** (`src/data/fixtures.test.ts`): the demo data obeys the domain rules (canonical unique stock IDs, valid prices, real collection members, compatible ports, licensed images only).
- **Service contracts** (`src/test/inventorySourceContract.ts`): behaviour every `InventorySource` must have, run on the local and on the HTTP adapter. The local adapter also has tests for latency (fake timers), injected failures, retry after failure and abort.
- **Requests sent again** (`src/test/requestServiceContract.ts`, `submissionKeys.test.ts`, `src/app/duplicateProtection.test.tsx`): what a service must do with an idempotency key, and when both forms keep it or make a new one.
- **Where a request goes** (`requestModes.test.tsx`): the words before and after sending in each request mode.
- **Failures** (`LookupSource` in `src/test/lookupSource.ts`, `submitFailures.test.tsx`): vehicles that fail or are not listed any more, and every reason a request can fail, in both request forms.
- **Components**: role and name queries, keyboard operation, pending and disabled states, right-to-left rendering.
- **Regression** (`src/features/vehicle-collection/sameNameRegression.test.tsx`): saved and compared vehicles keep their identity when two cards share a name and the list is reordered.
- **Stories**: every story renders in Chromium and passes axe; stories with a `play` function also check interaction. A story that names a viewport fails when it is drawn at another width. Stories are independent of their order: `.storybook/preview.tsx` also clears React Aria's live-announcer messages between stories.
- **Library guide** (`tests/architecture/library.test.ts`): every export is in [components.md](components.md), every component is in its table of dark surfaces, and every component folder has an Arabic and a 320 px story.

## Accessibility checks

Story tests run axe on every story (`a11y.test: 'error'`), so a violation fails the run. End-to-end tests scan the homepage in English and Arabic, the phone layout, search results, no results, the More filters drawer, a full comparison tray with its dialog, the vehicle preview, the quote page with errors, the general quote, Find a car for me, a guide, an interim page and the not-found page, against WCAG 2.0, 2.1 and 2.2 A and AA rules. Automated rules catch only part of WCAG. Passing them means no detected violations on those states, not conformance. Manual keyboard and screen-reader checks are still needed for each feature.

## End-to-end specs

| Spec                         | What it covers                                                                                                                                                                                                                                                                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `foundation.spec.ts`         | Titles, skip link, not found, interim page, Arabic shell and left-to-right stock IDs, reflow at 320 and 390                                                                                                                                                                                                                               |
| `home.spec.ts`               | Section order, pausing the hero and announcements, reduced motion, destination choice, empty comparison from the header, internal links only, session persistence after reload, Clear all with keyboard Undo, phone Show more, toasts never hiding focus                                                                                  |
| `security-policy.spec.ts`    | The documented headers on every kind of page, an inline script and a frame that the policy must stop, and a build without source maps or inlined fonts                                                                                                                                                                                    |
| `indexing.spec.ts`           | `noindex` in the first HTML of nine addresses and still there after rendering; no canonical link, description, sharing tag or structured data; an open robots.txt; icons that are real files and load under the content policy                                                                                                            |
| `search-url.spec.ts`         | One Enter for a stock ID, a word and text without suggestions, in three languages, with one history entry; full titles and six digits; a stock ID with other filters, old links and Back; campaign parameters; the calendar year; the Stock in Japan link; reload, Back and Forward; a corrected invalid link; no results                 |
| `saved-and-compare.spec.ts`  | From the saved list and the comparison to the quote of the right stock ID by mouse and keyboard; a similar car for a reserved vehicle; nested previews and Escape; focus after an emptied comparison on three pages; focus after removing a saved vehicle; the saved list inside a phone screen; reflow and axe at 320 in three languages |
| `accessibility.spec.ts`      | Axe scans of the states listed above                                                                                                                                                                                                                                                                                                      |
| `search-layout.spec.ts`      | Every chosen search value and the keyword example fit their field at 768, 1024, 1280 and 1440 in English, French and Arabic                                                                                                                                                                                                               |
| `header-layout.spec.ts`      | No horizontal scrolling and no squeezed header controls at 320, 390, 768, 1024 and 1280 in English, French and Arabic; tablet Saved and Help labels                                                                                                                                                                                       |
| `journeys.spec.ts`           | J1: search STK165047, preview, quote to Hambantota, busy button, focused confirmation; Arabic quote with errors; reserved vehicle. J2: hero to sourcing confirmation with a range error first. Both at 320, 390, 768, 1024 and 1440 on three engines; axe on the journey states                                                           |
| `compare-tray-focus.spec.ts` | The tray never hides keyboard focus: 1 to 3 vehicles, five viewports, English and Arabic, forward and reverse Tab (Chromium)                                                                                                                                                                                                              |
| `navigation.spec.ts`         | Where each kind of navigation lands: page links and links to the open page at the top, searches at the results, Back and Forward at the position left, hash links at their section; Back closes the preview, the drawer, the phone menu and the header panels and keeps focus in the page                                                 |
| `contact-fields.spec.ts`     | Phone country and number stay on one line with hints and errors and stack when narrow, in English, French and Arabic; finding a country by name or code; shared codes; browser autofill                                                                                                                                                   |
| `vehicle-details.spec.ts`    | The title looks like an action; the photo area opens the preview; Save and Compare keep their own presses; focus returns in every engine; a mouse press never moves the page; the Arabic preview keeps the vehicle name in order and lines up labels with values                                                                          |
| `dialogs-and-toasts.spec.ts` | Confirmations do not cover a dialog that opens after them; messages that wait stay usable beside the phone menu and cover none of its links, nor any filter control on a phone on its side; a budget with a thousands separator is accepted                                                                                               |
| `larger-text.spec.ts`        | Five pages do not scroll sideways at 390 px with a 32 px default font size, in English, French and Arabic                                                                                                                                                                                                                                 |
| `layout-stability.spec.ts`   | The quote page does not jump while the vehicle loads                                                                                                                                                                                                                                                                                      |
| `visit-memory.spec.ts`       | Language, currency and destination after a reload and in a new tab; damaged stored values; drafts after Back, reload and Clear draft; no personal detail in browser storage                                                                                                                                                               |
| `photographs.spec.ts`        | Local AVIF files at a fitting size, photographs far below the fold waiting, no page movement when they arrive, the preview note and its credits link, the hero pictures from tablet to desktop in three languages (vehicles whole, words clear of them and at least 4.5:1), and no hero picture download on phones                        |

## The same tests in HTTP mode

`playwright.http.config.ts` starts a mock with test scenarios and runs every spec above again on the HTTP build. Three things differ, and `tests/e2e/fixtures.ts` holds them: the form of a reference, the wait for the reference data after opening a page, and the missing link to a photo credit. Two more projects repeat the journeys with a stock that lists no stock IDs, or only some.

| Spec in `tests/e2e-http` | What it covers                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `browsing.spec.ts`       | Photographs from the service; focus after Back when the results arrive slowly; an open drawer kept when a late answer corrects the address; a failed, slow or wrong start; a failed search and collection that recover in place; a saved vehicle that stays when it cannot be loaded; Arabic at 320 and 1280; axe on these states; the site never sends the test header |
| `requests.spec.ts`       | What is sent and confirmed; a lost answer repeated with the same key and body; unavailable, too many requests, a refused email, a vehicle that was sold; French and Arabic at 320; axe on these states                                                                                                                                                                  |

## Coverage

There is no coverage threshold yet. The figure is reported so it can be watched as features arrive. The token generator CLI runs in a child process in its tests, so its file shows lower coverage than the behaviour it actually checks.

## Before handing over

Run `npm run verify`. Before a release or pull request, run `npm run verify:full`.
