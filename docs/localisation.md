# Localisation and right-to-left support

## Languages

| Kind                          | Languages                                                        | Behaviour                                                                                           |
| ----------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Complete catalogue            | English (`en`), French (`fr`), Arabic (`ar`, right to left)      | Interface fully translated                                                                          |
| Offered with English fallback | Spanish, Portuguese, German, Russian, Swahili, Japanese, Chinese | Content stays in English (`lang="en"`), and a status message says the language is not available yet |

The French and Arabic catalogues are first drafts written without a fluent reviewer. They cover the foundation and the vehicle card strings (`vehicle.*`). They need review by a fluent speaker before release. Known limits:

- Arabic plural forms for the comparison limit are written for all six categories. A test checks the form used for the limit of three; the others have not been reviewed.
- Arabic digits are not forced. Node's locale data formats `ar` with Western digits (3), and some browsers may use Arabic-Indic digits (٣). Whether to fix one style is an open design decision.
- Vehicle makes, models and variants stay in their original form in every language.
- Body-type and fuel names are translated; regional naming (for example "MPV" or "people carrier") has not been reviewed.

## Writing messages

- Declare messages with `defineMessages` from `react-intl`, with an `id` and an English `defaultMessage`. Use the typed form, for example `defineMessages<{ greeting: { name: string } }>(...)`, when a message has placeholders.
- Run `npm run i18n:extract` after adding or changing messages, then add the French and Arabic translations.
- `npm run i18n:check` fails if `en.json` is stale, or if a translation is missing a key, has an extra key, or changes the placeholders or ICU structure.
- ESLint rejects literal strings in JSX outside tests, stories and the Storybook token docs.
- Brand names and stock IDs are not translated. Wrap stock IDs as `<bdi dir="ltr">` so they keep their order in right-to-left text.

## Numbers, prices and units

- Prices are stored in US dollars and converted with `CurrencyProvider` (`features/locale`). Each currency has a rounding step; the converted amount is never shown as 0.
- Amounts are formatted with `Intl` through React Intl, with the currency code (`USD 14,900`, `13 700 EUR`) so the currency is never ambiguous.
- Mileage uses the `kilometer` unit and engine size the local abbreviation (`cc`, `cm³`).
- Demo exchange rates are fixed sample values, not live rates.

## Right-to-left

- CSS uses logical properties only (Stylelint enforces this), so layouts mirror automatically.
- Arabic uses Noto Sans Arabic, which loads only when Arabic characters are on the page.
- Letter spacing is forced to zero for Arabic (`[lang|='ar']`), because tracking breaks joined letters.
- Numbers, dates and prices are formatted through React Intl for the active locale.
- Vehicle titles use `dir="auto"`, and stock IDs and prices are wrapped in `LtrIsolate`, so mixed Latin and Arabic text keeps its order.
- Arrow-like icons (`mirrorInRtl`) flip in right-to-left; icons with meaning (heart, check) do not.

## Storybook

The **Language** toolbar switches stories between English, French, Arabic (right to left) and one fallback language. The **Currency** toolbar switches the demo currency. Every component has a `RightToLeft` story.
