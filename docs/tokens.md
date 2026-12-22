# Design tokens

## Source and outputs

`src/ui/tokens/tokens.json` is the only place token values are edited. `npm run tokens:generate` writes two files, and both are committed:

- `src/ui/tokens/tokens.css`: CSS custom properties on `:root`, plus media queries for responsive values and a zero-tracking rule for Arabic.
- `src/ui/tokens/tokens.ts`: a typed list of every token (name, value, resolved value, responsive overrides), plus the breakpoints and ready-made media queries.

Never edit the generated files. `npm run tokens:check` fails when they are out of date.

## Format

The source uses the Design Tokens Community Group style: every token has `$type` and `$value`, and references are written `{path.to.token}`. Supported types: `color`, `dimension`, `fontFamily`, `fontWeight`, `duration`, `cubicBezier`, `number`, `shadow`, `typography`.

## Tiers and names

| Tier      | Source group  | CSS name        | Use                                                               |
| --------- | ------------- | --------------- | ----------------------------------------------------------------- |
| Primitive | `primitive.*` | `--cc-ref-*`    | Raw palette and scales. Reference only.                           |
| Semantic  | `semantic.*`  | `--cc-*`        | Roles such as `--cc-color-text-primary`. Use these in components. |
| Component | `component.*` | `--cc-*`        | Component sizes such as `--cc-button-height-sm`.                  |
| Layout    | `layout.*`    | `--cc-layout-*` | Content width, margins, gutters, columns.                         |

A `typography` token becomes five properties: `--cc-type-<role>-family`, `-size`, `-line-height`, `-weight` and `-tracking`. Font sizes are emitted in `rem`, so they follow the user's text size setting.

`--cc-layout-reading-max` (48rem) is the widest line for forms, guides and interim pages. Use it instead of a fixed width.

## Breakpoints

Breakpoints are build-time values, because custom properties cannot be used inside media queries: `md` 48em (768px), `lg` 64em (1024px), `xl` 80em (1280px). Write media queries with these exact values, for example `@media (width >= 48em)`. `tokens:check` rejects any other width in a stylesheet. In TypeScript, use `mediaQueries.md` from `tokens.ts`.

A token can change by breakpoint through `$extensions["com.carchief"].responsive`, for example `{ "md": "40px" }`. The generator emits the override inside the matching media query.

## Validation

The generator stops with a clear error, and writes nothing, on:

- duplicate keys in the JSON
- a missing or unsupported `$type`
- an invalid value for the type
- missing or circular references, or a reference to a token of a different type
- names that are not kebab-case, or two tokens that would produce the same CSS name
- responsive overrides for undeclared breakpoints
- generated CSS that is malformed or references an undefined custom property

It also builds twice and compares the results to confirm the output is deterministic. Tests: `scripts/tokens/*.test.ts`.

## Stylelint guard rails

Outside `tokens.css`, colour, fill, stroke, z-index, border radius, box shadow and font family must use a variable or a keyword (system colours are allowed for forced-colours mode). Physical properties such as `margin-left` are rejected in favour of logical ones such as `margin-inline-start`.

## Browsing tokens

Storybook's **Foundations / Design tokens** stories render every group straight from `tokens.ts`: colour, typography, right-to-left typography, spacing, radii, elevation, focus, motion, layout and breakpoints, and component tokens.
