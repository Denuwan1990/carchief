# CarChief web app

The React front end for CarChief, a global used-vehicle sourcing service. This repository holds the **engineering foundation** (tooling, design tokens, global styles, fonts, localisation, routing, an accessible application shell, Storybook and the test setup) and the **component library core**: domain rules, synthetic demo data, local services, generic and vehicle-specific components, and their Storybook documentation. It also holds the **homepage**: announcement bar, header, hero with a joined search, vehicle collections, guided sourcing, explore, how it works, shipping, footer and a comparison tray, with search state, filters and the results page in the URL. On top of the homepage it holds the two **demonstration journeys**: a stock quote (search a stock ID, preview the vehicle, choose a destination port, request a quote) and **Find a car for me** (describe a car and ask for it to be found), plus a general quote and four short buying guides. Requests go to local simulated services and send nothing. Journeys that a later version builds (accounts, payments, the full vehicle page) open labelled interim pages.

All vehicles, prices, ports and request references are synthetic demonstration data. Nothing is sent to a real service.

The photographs are representative: they show the same model, never a listed vehicle. They come from Wikimedia Commons and keep their own licences, separate from the source code. The pictures on the first two hero slides were made with AI for the prototype and show no real vehicle, place or stock. See [src/data/photos/LICENCES.md](src/data/photos/LICENCES.md).

## Requirements

- Node.js 26.15.1 (see `.nvmrc`). With nvm: `nvm use`.
- npm 11.21.3 or later (bundled with that Node release).

`engine-strict` is on, so npm refuses to install with another major Node version.

## Getting started

```bash
nvm use
npm ci
npm run dev            # http://localhost:5173
npm run storybook      # http://localhost:6006
```

Browser tests also need the Playwright browsers once per machine: `npx playwright install chromium firefox webkit`.

## Scripts

| Script                         | What it does                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `dev`                          | Vite development server                                                                   |
| `build`                        | Type-check all projects, then build to `dist/`                                            |
| `preview`                      | Serve the production build on port 4173                                                   |
| `typecheck`                    | `tsc -b` across app, tooling and browser-test projects                                    |
| `lint`                         | ESLint, including accessibility, hooks, i18n and architecture boundary rules              |
| `lint:css`                     | Stylelint: logical properties and token-only values                                       |
| `format`, `format:check`       | Prettier                                                                                  |
| `tokens:generate`              | Build `src/ui/tokens/tokens.css` and `tokens.ts` from `tokens.json`                       |
| `tokens:check`                 | Fail if the generated token files are stale or a stylesheet uses an undeclared breakpoint |
| `i18n:extract`                 | Extract English messages from the source into `src/i18n/messages/en.json`                 |
| `i18n:check`                   | Fail if `en.json` is stale, or if French or Arabic miss a key or break a placeholder      |
| `i18n:review-export <file>`    | Write all messages as one CSV for a translation reviewer                                  |
| `test`                         | Unit, component and tooling tests (Vitest)                                                |
| `test:stories`                 | Storybook stories as browser tests, including axe checks (Vitest browser mode)            |
| `test:coverage`                | `test` with V8 coverage in `coverage/`                                                    |
| `test:e2e`                     | Build, then Playwright on Chromium, Firefox, WebKit and a phone viewport, with axe scans  |
| `storybook`, `build-storybook` | Storybook development server and static build                                             |
| `audit`                        | `npm audit` for production dependencies at high severity                                  |
| `verify`                       | Fast local gate: format, lint, CSS lint, types, tokens, i18n, tests                       |
| `verify:full`                  | `verify` plus story tests, Storybook build, end-to-end tests and audit                    |

Run `npm run verify` before every change you hand over, and `npm run verify:full` before a release or a pull request.

## Project layout

```
src/
  app/         application shell: providers, routes, layout, error boundary
  domain/      pure rules: stock IDs, prices, currency, compare, ranges, destinations
  data/        synthetic demo vehicles, collections, ports and currencies
  services/    inventory, quote and sourcing interfaces with local adapters
  ui/          generic component library: tokens, primitives, composites
  automotive/  vehicle components: card, price, status, specifications, save, compare
  features/    stateful behaviour: locale and currency, inventory, search, destination, wishlist, compare, announcements
  sections/    homepage sections: header, hero, collections, explore, footer and others
  features/enquiries/  quote and sourcing forms, contact fields, simulated submit
  pages/       route-level pages: home, quote, find a car, guides and interim pages
  i18n/        languages, catalogues and message files
  test/        shared test helpers and contract suites (tests only)
public/       files served unchanged: robots.txt and the site icon
scripts/      token generator, localisation check and translation review export
tests/
  architecture/  lint-rule fixtures for the import boundaries
  e2e/           Playwright tests
.storybook/   Storybook configuration
docs/         developer documentation
```

## Documentation

- [Architecture, import boundaries and state ownership](docs/architecture.md)
- [Homepage: sections, search URL and shared state](docs/homepage.md)
- [Journeys: stock quote, find a car, guides](docs/journeys.md)
- [Component library](docs/components.md)
- [Domain rules, demo data and services](docs/data-and-services.md)
- [Design tokens](docs/tokens.md)
- [Testing](docs/testing.md)
- [Accessibility](docs/accessibility.md)
- [Localisation and right-to-left support](docs/localisation.md)
- [Security: rules, field limits, headers, search engines, source maps](docs/security.md)
- [Search engines: proposal for a public site](docs/production-seo.md)
- [Dependencies, assets and licences](docs/dependencies.md)
- [Known limitations](docs/limitations.md)
