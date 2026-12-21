# Architecture

## Stack

React 19 with Vite 8 and strict TypeScript 6. Routing uses React Router 8 (`BrowserRouter`). Styling is CSS Modules plus generated CSS custom properties, with no runtime CSS-in-JS. Accessible behaviour for complex widgets will come from React Aria Components. Formatting and messages use React Intl.

## Composition

`src/main.tsx` loads the global stylesheet and renders `App`:

```
LocaleProvider          interface language, document lang and dir, React Intl, React Aria I18nProvider
  ErrorBoundary         translated fallback with a reload action
    BrowserRouter
      AppRoutes         layout route: skip link, header, main; index page and not-found page
```

`LocaleProvider` is the single owner of the interface language. It passes the same locale to React Intl and to React Aria, and it sets `lang` and `dir` on the `html` element.

## Layers and import rules

Each folder under `src/` is a layer. A layer may import only the layers listed for it. ESLint (`no-restricted-imports`, generated from one table in `eslint.config.js`) enforces this. `import-x/no-cycle` rejects import cycles.

| Layer        | May import                                       | Purpose                                               |
| ------------ | ------------------------------------------------ | ----------------------------------------------------- |
| `ui`         | nothing                                          | Design-system library: tokens, primitives, composites |
| `domain`     | nothing (and no React)                           | Pure types and rules                                  |
| `automotive` | `ui`, `domain`                                   | Vehicle-specific presentational components            |
| `data`       | `domain`                                         | Static or mock data                                   |
| `services`   | `domain`, `data`                                 | Data access behind interfaces                         |
| `i18n`       | nothing                                          | Languages and message catalogues                      |
| `features`   | `ui`, `automotive`, `domain`, `services`, `i18n` | Stateful behaviour                                    |
| `sections`   | `ui`, `automotive`, `features`, `i18n`           | Page sections                                         |
| `pages`      | `sections`, `ui`                                 | Route-level composition                               |
| `app`        | everything above                                 | Providers, router, shell                              |
| `test`       | for tests only                                   | Shared test helpers                                   |

Only `app`, `features`, `i18n`, `ui` and `test` exist so far. The other layers are reserved, and the rules already apply to them.

Further rules:

- Outside `ui`, import the library from `@/ui` only (the stylesheet `@/ui/styles.css` is the one exception). Outside `automotive`, import from `@/automotive` only.
- Inside `ui`, tokens import no components, and primitives import no composites.
- Cross-folder imports use the `@/` alias. `../../` is rejected.
- Production code never imports `@/test`.

The path alias `@/*` points to `src/*` and is configured in `tsconfig.app.json`, `vite.config.ts` (also used by Vitest and Storybook) and the ESLint TypeScript resolver.

`tests/architecture/boundaries.test.ts` runs the real ESLint configuration against virtual files. It checks that 16 forbidden imports fail, that allowed imports pass, and that a cycle between two fixture files is reported.

## TypeScript

`tsconfig.base.json` enables `strict` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `erasableSyntaxOnly` and the unused-code checks. There are four projects: `app` (browser code, Storybook config), `node` (configs, scripts, architecture tests), `e2e` (Playwright) and the root that references them.
