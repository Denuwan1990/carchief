# Architecture

## Stack

React 19 with Vite 8 and strict TypeScript 6. Routing uses React Router 8 (`BrowserRouter`). Styling is CSS Modules plus generated CSS custom properties, with no runtime CSS-in-JS. Accessible behaviour for interactive widgets (buttons, toggle buttons, combobox, dialog, toast, checkbox group) comes from React Aria Components, wrapped by the library so pages never use React Aria directly. Formatting and messages use React Intl.

## Composition

`src/main.tsx` loads the global stylesheet and renders `App`:

```
LocaleProvider          interface language, document lang and dir, React Intl, React Aria I18nProvider
  ErrorBoundary         last resort: translated fallback with a reload action
    BrowserRouter
      ReferenceDataGate HTTP mode only: loads the reference data, with a loading and a retry state
      AppProviders      shared state (see State ownership), React Aria router bridge
        AppRoutes       layout route: skip link, announcement bar, header, main, footer, compare tray;
                        a second ErrorBoundary inside main replaces only the page that failed
                        index: HomePage; quote: QuotePage; find-a-car: SourcingPage;
                        guides and guides/:slug: guides; info/:slug: interim page;
                        old interim addresses redirect; anything else: not found
```

Services and reference data are chosen in one place, `src/app/services.ts`:

- `createServices()` gives the inventory, quote, sourcing and reference data services, all local or all over HTTP. `VITE_DATA_SOURCE` decides when the site is built ([api-integration.md](api-integration.md#two-modes)). `AppProviders` puts them into contexts, and a test or story can pass its own.
- `initialReferenceData` is what the interface must know before its first search: the search catalogue with its price bands, currencies, destination countries, ports and the request mode (`ReferenceData`). The local data is part of the build, so the first render waits for nothing. In HTTP mode it is null and `ReferenceDataGate` loads it before anything else. `AppProviders` stops with a clear error when there is none.

`LocaleProvider` is the single owner of the interface language. It passes the same locale to React Intl and to React Aria, and it sets `lang` and `dir` on the `html` element.

## Layers and import rules

Each folder under `src/` is a layer. A layer may import only the layers listed for it. ESLint (`no-restricted-imports`, generated from one table in `eslint.config.js`) enforces this. `import-x/no-cycle` rejects import cycles.

| Layer        | May import                                       | Purpose                                               |
| ------------ | ------------------------------------------------ | ----------------------------------------------------- |
| `ui`         | nothing                                          | Design-system library: tokens, primitives, composites |
| `domain`     | nothing (and no React)                           | Pure types and rules                                  |
| `automotive` | `ui`, `domain`                                   | Vehicle-specific presentational components            |
| `data`       | `domain`                                         | Static or mock data                                   |
| `services`   | `domain`; `data` in two files (see below)        | Data access behind interfaces                         |
| `i18n`       | nothing                                          | Languages and message catalogues                      |
| `features`   | `ui`, `automotive`, `domain`, `services`, `i18n` | Stateful behaviour                                    |
| `sections`   | `ui`, `automotive`, `features`, `i18n`           | Page sections                                         |
| `pages`      | `sections`, `ui`                                 | Route-level composition                               |
| `app`        | everything above; `data` in few files            | Providers, router, shell                              |
| `test`       | for tests only                                   | Shared test helpers                                   |

`sections` cannot import `domain` directly; the few domain helpers a section needs (for example the vehicle title) are re-exported by a feature.

Further rules:

- Only named files may import `data`: `LocalInventorySource.ts` and `localReferenceData.ts` in `services`, and `services.ts`, `AppRoutes.tsx` (the image credits page) and the stories in `app`. Everything else receives its data through a service or a provider, so the demonstration data can be replaced in one place. Tests may import it.
- Only `src/app/services.ts` may import the HTTP adapters (`@/services/http`), and the HTTP adapters never import the local ones or `data`. Nothing in `src` imports `tools`.
- Outside `ui`, import the library from `@/ui` only (the stylesheet `@/ui/styles.css` is the one exception). Outside `automotive`, import from `@/automotive` only.
- Inside `ui`, tokens import no components, and primitives import no composites.
- Cross-folder imports use the `@/` alias. `../../` is rejected.
- Production code never imports `@/test`.

The path alias `@/*` points to `src/*` and is configured in `tsconfig.app.json`, `vite.config.ts` (also used by Vitest and Storybook) and the ESLint TypeScript resolver.

`tests/architecture/boundaries.test.ts` runs the real ESLint configuration against virtual files. It checks that 28 forbidden imports fail, that allowed imports pass, and that a cycle between two fixture files is reported.

## TypeScript

`tsconfig.base.json` enables `strict` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `erasableSyntaxOnly` and the unused-code checks. There are five projects: `app` (browser code, Storybook config), `node` (configs, scripts, architecture tests), `integration` (mock API, API and contract tests), `e2e` (Playwright) and the root that references them.

## State ownership

There is no global store. Each piece of shared state has one owner, a narrow React context:

| State                             | Owner                                                                                       | Keyed by                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Interface language                | `LocaleProvider` (`features/locale`)                                                        | language code                                   |
| Currency                          | `CurrencyProvider` (`features/locale`)                                                      | currency code                                   |
| Saved vehicles                    | `WishlistProvider` (`features/wishlist`)                                                    | stock ID                                        |
| Comparison (max 3)                | `CompareProvider` (`features/compare`)                                                      | stock ID                                        |
| Inventory source and catalogue    | `InventoryProvider` (`features/inventory`)                                                  | stock ID                                        |
| Destination country and port      | `DestinationProvider` (`features/destination`)                                              | port code                                       |
| Applied search                    | the URL query, read through `useAppliedSearch` (`features/inventory-search`)                | query keys                                      |
| Notifications                     | `ToastProvider` (`features/announcements`)                                                  | toast id                                        |
| Quote and sourcing services       | `EnquiryServicesProvider` (`features/enquiries`)                                            | none                                            |
| Unsent requests (quote, sourcing) | `RequestDraftsProvider` (`features/enquiries`), in memory only; never in the URL or storage | request key (stock ID, general quote, sourcing) |
| Results page, drawer filters      | the URL query, through `searchCodec`                                                        | query keys                                      |
| Scroll position per history entry | `useScrollRestoration` (`app`), in memory for the visit                                     | location key                                    |
| Sticky surfaces and overlays      | `StickyInsetProvider` (`ui`)                                                                | registration                                    |

Components in `ui` and `automotive` are presentational: they receive state and callbacks as props. `features/vehicle-collection` connects them to these owners. `LocaleProvider` wraps the error boundary; every other provider is mounted once by `AppProviders` inside the router. Saved vehicles and the comparison are kept as stock IDs in the tab's session storage (`createStockIdStore` in `services`, validated by `restoreStockIds` in `domain`); `App` passes the storage to `AppProviders`, while tests and stories pass none and so store nothing. Language, currency and destination are kept in the same tab storage, one versioned value each (`createSessionValueStore` in `services`, wired in `app/preferenceStores.ts`), and pass the rules in `domain/preferences.ts` before use. Unsent requests are never stored: `RequestDraftsProvider` holds them in memory above the routes, so a reload or a closed tab removes them. See [components.md](components.md) and [data-and-services.md](data-and-services.md).

## Script size

The build makes one JavaScript file of 914 kB (274 kB gzip). Vite prints a notice above 500 kB. When it was 890 kB, measured with a private source map (the normal build has none, see [security.md](security.md#source-maps)), React DOM is about 207 kB, React Aria and React Stately about 220 kB, the router 39 kB, all application code about 210 kB, and the three message catalogues about 109 kB.

It is one file on purpose for now. Splitting the libraries into a second file would silence the notice without sending fewer bytes. Two changes would send fewer: loading French and Arabic only when chosen (about 78 kB before compression), and loading the request, guide and credits pages on demand. Both add a loading state to navigation or to the first screen of a returning visitor, so they belong to a performance phase with its own measurements.
