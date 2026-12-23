# Dependencies, assets and licences

## Policy

- Exact versions only (`save-exact=true`), with the lockfile committed. Install with `npm ci`.
- The project `.npmrc` sets the public npm registry and contains no credentials. Never add tokens to it.
- Do not install with `--force` or `--legacy-peer-deps`, and do not run `npm audit fix --force`.
- npm install scripts are off unless approved in `package.json` under `allowScripts`. Both entries are denied on purpose: `esbuild` and `fsevents` ship working prebuilt binaries, and their scripts only rebuild or re-check them.
- Add a dependency only when the code first needs it.

## Runtime dependencies

| Package                               | Version | Licence      | Purpose                                         |
| ------------------------------------- | ------- | ------------ | ----------------------------------------------- |
| react, react-dom                      | 19.3.1  | MIT          | UI runtime                                      |
| react-router                          | 8.5.4   | MIT          | Routing                                         |
| react-intl                            | 12.2.3  | BSD-3-Clause | Messages and formatting                         |
| react-aria-components                 | 1.23.0  | Apache-2.0   | Accessible widget behaviour and `I18nProvider`  |
| lucide-react                          | 1.91.0  | ISC          | Interface icons (tree-shaken, imported by name) |
| @fontsource-variable/manrope, inter   | 5.3.2   | OFL-1.1      | Self-hosted fonts                               |
| @fontsource-variable/noto-sans-arabic | 5.3.1   | OFL-1.1      | Self-hosted Arabic font                         |

Development tools are listed in `package.json`. Two of them serve only the API tests and are never part of a build:

| Package | Version | Licence | Purpose                                                                                       |
| ------- | ------- | ------- | --------------------------------------------------------------------------------------------- |
| ajv     | 8.20.0  | MIT     | Checks the answers of the mock and the bodies of the site against the schemas of the contract |
| js-yaml | 5.6.1   | MIT     | Reads the contract, which is a YAML file                                                      |

The site checks answers with its own decoders, because a schema library in the browser would add weight to every visit.

## Security audit

`npm audit` reported 0 vulnerabilities, for both production and all dependencies, on the initial install. `npm run audit` checks production dependencies at high severity and is part of `verify:full`.

## Assets

| Asset                            | Source                                                                           | Licence                                       | Notes                                                                                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Manrope, Inter, Noto Sans Arabic | Fontsource npm packages                                                          | SIL OFL 1.1                                   | See `src/ui/tokens/FONT-LICENSES.md`                                                                                                                     |
| Interface icons                  | `lucide-react` package                                                           | ISC                                           | Rendered through the `Icon` primitive                                                                                                                    |
| Site icon                        | Drawn for this project (`public/favicon.svg`; `favicon.ico` is made from it)     | Project's own                                 | A placeholder until a brand icon is confirmed.                                                                                                           |
| Documentation illustration       | Drawn for this project (inline SVG in `src/automotive/sampleData.ts`)            | Project's own                                 | Used only in Storybook to show the card's image state. It is labelled as an illustration, not a photograph.                                              |
| Homepage hero illustrations      | Drawn for this project (`src/sections/Hero/HeroIllustration.tsx`)                | Project's own                                 | Line drawings shown when a hero picture cannot load.                                                                                                     |
| Vehicle photographs (7)          | Wikimedia Commons, one file per vehicle, listed in `src/data/photos/LICENCES.md` | CC BY-SA 4.0 (5), CC BY 4.0 (1), CC0 1.0 (1)  | Representative photographs of the same model, never the listed vehicle. Edited; the changes are listed per file.                                         |
| Hero pictures of vehicles (2)    | Generated in Figma Make for the CarChief prototype                               | Made for this project, not under a CC licence | Decorative, on hero slides 1 and 2 from 48em. Labelled as illustrations, not actual stock. Origin and changes are in `src/data/photos/LICENCES.md`.      |
| Hero photograph of a car carrier | Wikimedia Commons, Puget Sound, United States                                    | CC0 1.0                                       | Decorative, on hero slide 3 from 48em. Labelled as an illustration, not a CarChief route.                                                                |
| Shipping route map               | Drawn for this project (`src/sections/ShippingRouteMap`)                         | Project's own                                 | Schematic dot map built from simplified shapes. No third-party map, tile or image.                                                                       |
| Calling-code data                | Google libphonenumber v9.0.46, `CountryCodeToRegionCodeMap`                      | Apache-2.0                                    | Restructured in `src/domain/contactCountries.ts`; the library itself is not installed. See [data-and-services.md](data-and-services.md#phone-countries). |

The photographs keep their own licences, separate from this repository's source code. Edited versions of the CC BY-SA files stay under CC BY-SA 4.0. The visible credits are at `/info/image-credits`.

To add a photograph: get the owner's approval for that exact file, check its licence at the source, then add the files to `src/data/photos`, a row in `src/data/imageLicences.ts` and in `src/data/photos/LICENCES.md`, and the image in `src/data/photos.ts`. The fixture tests fail if a vehicle image has no registered licence. Images are served from this app, never from a third-party address. `CCD-104420` keeps the missing-photo state on purpose.

### lucide-react

Added in this step because the card, status, compare, save, alert and dialog components need icons. Hand-drawn SVGs would mean maintaining dozens of paths and their right-to-left variants. The package is ISC-licensed, tree-shakes per icon, has no runtime dependencies and was already the approved icon set in the design system. `npm audit` reported 0 vulnerabilities after installing it.
