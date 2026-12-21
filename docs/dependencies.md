# Dependencies, assets and licences

## Policy

- Exact versions only (`save-exact=true`), with the lockfile committed. Install with `npm ci`.
- The project `.npmrc` sets the public npm registry and contains no credentials. Never add tokens to it.
- Do not install with `--force` or `--legacy-peer-deps`, and do not run `npm audit fix --force`.
- npm install scripts are off unless approved in `package.json` under `allowScripts`. Both entries are denied on purpose: `esbuild` and `fsevents` ship working prebuilt binaries, and their scripts only rebuild or re-check them.
- Add a dependency only when the code first needs it.

## Runtime dependencies

| Package                               | Version | Licence      | Purpose                                        |
| ------------------------------------- | ------- | ------------ | ---------------------------------------------- |
| react, react-dom                      | 19.3.1  | MIT          | UI runtime                                     |
| react-router                          | 8.5.4   | MIT          | Routing                                        |
| react-intl                            | 12.2.3  | BSD-3-Clause | Messages and formatting                        |
| react-aria-components                 | 1.23.0  | Apache-2.0   | Accessible widget behaviour and `I18nProvider` |
| @fontsource-variable/manrope, inter   | 5.3.2   | OFL-1.1      | Self-hosted fonts                              |
| @fontsource-variable/noto-sans-arabic | 5.3.1   | OFL-1.1      | Self-hosted Arabic font                        |

Development tools are listed in `package.json`.

## Security audit

`npm audit` reported 0 vulnerabilities, for both production and all dependencies, on the initial install. `npm run audit` checks production dependencies at high severity and is part of `verify:full`.

## Assets

| Asset                            | Source                  | Licence     | Notes                                |
| -------------------------------- | ----------------------- | ----------- | ------------------------------------ |
| Manrope, Inter, Noto Sans Arabic | Fontsource npm packages | SIL OFL 1.1 | See `src/ui/tokens/FONT-LICENSES.md` |

No photography, vehicle images or icons are included yet. Every asset added later needs a row here with its source and licence.
