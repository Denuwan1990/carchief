# Testing

| Level              | Tool                                                                                            | Location                                      | Command                 |
| ------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------- |
| Unit and component | Vitest, jsdom, Testing Library, user-event, jest-dom                                            | `src/**/*.test.{ts,tsx}`                      | `npm test`              |
| Tooling            | Vitest (Node)                                                                                   | `scripts/**/*.test.ts`, `tests/architecture/` | `npm test`              |
| Stories            | Vitest browser mode (Chromium via Playwright) with the Storybook plugin and axe                 | `src/**/*.stories.tsx`                        | `npm run test:stories`  |
| End to end         | Playwright on Chromium, Firefox, WebKit and a 390px phone viewport, with `@axe-core/playwright` | `tests/e2e/`                                  | `npm run test:e2e`      |
| Coverage           | V8                                                                                              | `coverage/`                                   | `npm run test:coverage` |

## Conventions

- Render components with `renderWithProviders` from `@/test/render`. It wraps the locale and currency providers and a memory router, and it takes `language`, `currency` and `route` options. Its `rerender` keeps the same providers, so state survives a re-render.
- Query by role and accessible name. Use `user-event` for interaction.
- Test behaviour a user or developer depends on, not implementation details.
- Every end-to-end test fails on a console error, an uncaught page error or any request to another origin (`tests/e2e/fixtures.ts`).

## Kinds of tests in the library

- **Domain rules** (`src/domain`): table-driven, one row per case, including boundaries and invalid input.
- **Fixtures** (`src/data/fixtures.test.ts`): the demo data obeys the domain rules (canonical unique stock IDs, valid prices, real collection members, compatible ports, licensed images only).
- **Service contracts** (`src/test/inventorySourceContract.ts`): behaviour every `InventorySource` must have. The local adapter also has tests for latency (fake timers), injected failures, retry after failure and abort.
- **Components**: role and name queries, keyboard operation, pending and disabled states, right-to-left rendering.
- **Regression** (`src/features/vehicle-collection/sameNameRegression.test.tsx`): saved and compared vehicles keep their identity when two cards share a name and the list is reordered.
- **Stories**: every story renders in Chromium and passes axe; stories with a `play` function also check interaction. Stories are independent of their order: `.storybook/preview.tsx` clears React Aria's live-announcer messages between stories.

## Accessibility checks

Story tests run axe on every story (`a11y.test: 'error'`), so a violation fails the run. End-to-end tests scan the foundation page in English and Arabic, and the not-found page, against WCAG 2.0, 2.1 and 2.2 A and AA rules. Automated rules catch only part of WCAG. Passing them means no detected violations on those states, not conformance. Manual keyboard and screen-reader checks are still needed for each feature.

## Coverage

There is no coverage threshold yet. The figure is reported so it can be watched as features arrive. The token generator CLI runs in a child process in its tests, so its file shows lower coverage than the behaviour it actually checks.

## Before handing over

Run `npm run verify`. Before a release or pull request, run `npm run verify:full`.
