# CarChief web app

The React front end for CarChief, a global used-vehicle sourcing service. This repository holds the **engineering foundation** (tooling, design tokens, global styles, fonts, localisation, routing, an accessible application shell, Storybook and the test setup) and the **component library core**: domain rules, synthetic demo data, local services, generic and vehicle-specific components, and their Storybook documentation. It also holds the **homepage**: announcement bar, header, hero with a joined search, vehicle collections, guided sourcing, explore, how it works, shipping, footer and a comparison tray, with search state, filters and the results page in the URL. On top of the homepage it holds the two **demonstration journeys**: a stock quote (search a stock ID, preview the vehicle, choose a destination port, request a quote) and **Find a car for me** (describe a car and ask for it to be found), plus a general quote and four short buying guides. By default, requests go to local simulated services and send nothing. The same site can also run over HTTP, against a proposed API contract and a mock API on your own computer. Journeys that a later version builds (accounts, payments, the full vehicle page) open labelled interim pages.

All vehicles, prices, ports and request references are synthetic demonstration data. Nothing is sent to a real service. The API contract is a proposal, not the API of CarChief, and the mock is a test tool, not a backend.

The photographs are representative: they show the same model, never a listed vehicle. They come from Wikimedia Commons and keep their own licences, separate from the source code. The pictures on the first two hero slides were made with AI for the prototype and show no real vehicle, place or stock. See [src/data/photos/LICENCES.md](src/data/photos/LICENCES.md).

## Requirements

- Node.js 26.15.1 (see `.nvmrc`). With nvm: `nvm use`.
- npm 11.21.3 or later (bundled with that Node release).
- macOS, Linux or WSL for HTTP mode. `dev:http`, `build:http` and `preview:http` set a variable the way those shells do, so they do not run in the Windows Command Prompt or PowerShell; neither do `test:e2e:http` and `verify:full`, which use them. The project has not been tested on Windows.

`engine-strict` is on, so npm refuses to install with another major Node version.

## Getting started

```bash
nvm use
npm ci
npm run dev            # http://localhost:5173
npm run storybook      # http://localhost:6006
```

To see the site work over HTTP, use two terminals:

```bash
npm run mock-api       # http://127.0.0.1:8787/api/v1
npm run dev:http       # http://localhost:5174 (stop `npm run dev` first)
```

Modes, commands, contract and the way to a real service: [docs/api-integration.md](docs/api-integration.md).

Browser tests also need the Playwright browsers once per machine: `npx playwright install chromium firefox webkit`.

## Scripts

| Script                                   | What it does                                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| `dev`                                    | Vite development server                                                                     |
| `build`                                  | Type-check all projects, then build to `dist/`                                              |
| `preview`                                | Serve the production build on port 4173                                                     |
| `mock-api`                               | Mock API on 127.0.0.1:8787, for HTTP mode                                                   |
| `dev:http`, `build:http`, `preview:http` | The same as above in HTTP mode: port 5174, folder `dist-http/`, port 4174                   |
| `typecheck`                              | `tsc -b` across app, tooling, API and browser-test projects                                 |
| `lint`                                   | ESLint, including accessibility, hooks, i18n and architecture boundary rules                |
| `lint:css`                               | Stylelint: logical properties and token-only values                                         |
| `format`, `format:check`                 | Prettier                                                                                    |
| `tokens:generate`                        | Build `src/ui/tokens/tokens.css` and `tokens.ts` from `tokens.json`                         |
| `tokens:check`                           | Fail if the generated token files are stale or a stylesheet uses an undeclared breakpoint   |
| `i18n:extract`                           | Extract English messages from the source into `src/i18n/messages/en.json`                   |
| `i18n:check`                             | Fail if `en.json` is stale, or if French or Arabic miss a key or break a placeholder        |
| `i18n:review-export <file>`              | Write all messages as one CSV for a translation reviewer                                    |
| `test`                                   | Unit, component, tooling and API tests (Vitest)                                             |
| `test:api`                               | Only the API tests: client, adapters, mock and contract                                     |
| `test:stories`                           | Storybook stories as browser tests, including axe checks (Vitest browser mode)              |
| `test:coverage`                          | `test` with V8 coverage in `coverage/`                                                      |
| `test:e2e`                               | Build, then Playwright on Chromium, Firefox, WebKit and a phone viewport, with axe scans    |
| `test:e2e:http`                          | Build in HTTP mode, then the same browser tests and those for service failures, with a mock |
| `storybook`, `build-storybook`           | Storybook development server and static build                                               |
| `audit`                                  | `npm audit` for production dependencies at high severity                                    |
| `verify`                                 | Fast local gate: format, lint, CSS lint, types, tokens, i18n, tests                         |
| `verify:full`                            | `verify` plus story tests, Storybook build, end-to-end tests in both modes and audit        |

Run `npm run verify` before every change you hand over, and `npm run verify:full` before a release or a pull request.

## Project layout

```
src/
  app/         application shell: providers, routes, layout, error boundary
  domain/      pure rules: stock IDs, prices, currency, compare, ranges, destinations
  data/        synthetic demo vehicles, collections, ports and currencies
  services/    inventory, quote, sourcing and reference data interfaces with local and HTTP adapters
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
  contract/      the API contract, the mock and the decoders agree
  integration/   HTTP client, adapters and mock over a real local connection
  e2e/           Playwright tests, for both modes
  e2e-http/      Playwright tests for service failures
tools/
  mock-api/      mock API for this computer only
.storybook/   Storybook configuration
docs/         developer documentation, and the proposed API contract in docs/api
```

## Documentation

- [Architecture, import boundaries and state ownership](docs/architecture.md)
- [Homepage: sections, search URL and shared state](docs/homepage.md)
- [Journeys: stock quote, find a car, guides](docs/journeys.md)
- [Component library](docs/components.md)
- [Domain rules, demo data and services](docs/data-and-services.md)
- [API integration: HTTP mode, contract, mock, way to a real service](docs/api-integration.md)
- [Design tokens](docs/tokens.md)
- [Testing](docs/testing.md)
- [Accessibility](docs/accessibility.md)
- [Localisation and right-to-left support](docs/localisation.md)
- [Security: rules, field limits, headers, search engines, source maps](docs/security.md)
- [Search engines: proposal for a public site](docs/production-seo.md)
- [Dependencies, assets and licences](docs/dependencies.md)
- [Known limitations](docs/limitations.md)
