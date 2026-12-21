# Testing

| Level              | Tool                                                                                            | Location                                      | Command                 |
| ------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------- |
| Unit and component | Vitest, jsdom, Testing Library, user-event, jest-dom                                            | `src/**/*.test.{ts,tsx}`                      | `npm test`              |
| Tooling            | Vitest (Node)                                                                                   | `scripts/**/*.test.ts`, `tests/architecture/` | `npm test`              |
| Stories            | Vitest browser mode (Chromium via Playwright) with the Storybook plugin and axe                 | `src/**/*.stories.tsx`                        | `npm run test:stories`  |
| End to end         | Playwright on Chromium, Firefox, WebKit and a 390px phone viewport, with `@axe-core/playwright` | `tests/e2e/`                                  | `npm run test:e2e`      |
| Coverage           | V8                                                                                              | `coverage/`                                   | `npm run test:coverage` |

## Conventions

- Render components with `renderWithProviders` from `@/test/render`. It wraps the locale provider and a memory router, and it takes `language` and `route` options.
- Query by role and accessible name. Use `user-event` for interaction.
- Test behaviour a user or developer depends on, not implementation details.
- Every end-to-end test fails on a console error, an uncaught page error or any request to another origin (`tests/e2e/fixtures.ts`).

## Accessibility checks

Story tests run axe on every story (`a11y.test: 'error'`), so a violation fails the run. End-to-end tests scan the foundation page in English and Arabic, and the not-found page, against WCAG 2.0, 2.1 and 2.2 A and AA rules. Automated rules catch only part of WCAG. Passing them means no detected violations on those states, not conformance. Manual keyboard and screen-reader checks are still needed for each feature.

## Coverage

There is no coverage threshold yet. The figure is reported so it can be watched as features arrive. The token generator CLI runs in a child process in its tests, so its file shows lower coverage than the behaviour it actually checks.

## Before handing over

Run `npm run verify`. Before a release or pull request, run `npm run verify:full`.
