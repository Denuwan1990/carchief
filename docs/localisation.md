# Localisation and right-to-left support

## Languages

| Kind                          | Languages                                                        | Behaviour                                                                                           |
| ----------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Complete catalogue            | English (`en`), French (`fr`), Arabic (`ar`, right to left)      | Interface fully translated                                                                          |
| Offered with English fallback | Spanish, Portuguese, German, Russian, Swahili, Japanese, Chinese | Content stays in English (`lang="en"`), and a status message says the language is not available yet |

The French and Arabic catalogues are machine-assisted drafts written without a fluent reviewer. They cover every interface message, including the drawer, the preview, the quote and sourcing forms and the guides. They need review by a fluent speaker before release: `npm run i18n:review-export -- <file.csv>` writes every message with its English source, both translations, a "machine-assisted, not reviewed" status and the ICU arguments a reviewer must keep. Known limits:

- Arabic plurals are written for all six categories (zero, one, two, few, many, other). Tests check the comparison limit and the drawer's "Show N vehicles" for 0, 1, 2, 3 and 12; the other messages have not been reviewed.
- Arabic digits are not forced. Node's locale data formats `ar` with Western digits (3), and some browsers may use Arabic-Indic digits (٣). Whether to fix one style is an open design decision.
- Vehicle makes, models and variants stay in their original form in every language.
- Body-type and fuel names are translated; regional naming (for example "MPV" or "people carrier") has not been reviewed.

## Writing messages

- Declare messages with `defineMessages` from `react-intl`, with an `id` and an English `defaultMessage`. Use the typed form, for example `defineMessages<{ greeting: { name: string } }>(...)`, when a message has placeholders.
- Run `npm run i18n:extract` after adding or changing messages, then add the French and Arabic translations.
- `npm run i18n:check` fails if `en.json` is stale, or if a translation is missing a key, has an extra key, or changes the placeholders or ICU structure.
- ESLint rejects literal strings in JSX outside tests, stories and the Storybook token docs.
- Brand names and stock IDs are not translated. Wrap stock IDs as `<bdi dir="ltr">` so they keep their order in right-to-left text.

- Action labels use sentence case in English, and the same action keeps the same words everywhere (`copy.test.ts`). Brand names, stock IDs and place names keep their own capitals.

## Numbers, prices and units

- Prices are stored in US dollars and converted with `CurrencyProvider` (`features/locale`). Each currency has a rounding step; the converted amount is never shown as 0.
- Amounts are formatted with `Intl` through React Intl, with the currency code (`USD 14,900`, `13 700 EUR`) so the currency is never ambiguous.
- Mileage uses the `kilometer` unit and engine size the local abbreviation (`cc`, `cm³`).
- Demo exchange rates are fixed sample values, not live rates.
- Phone numbers and budgets accept digits of any script. French two-part punctuation (`?`, `!`, `:`, `;` and guillemets) takes a no-break space, and `copy.test.ts` checks it.

## Right-to-left

- CSS uses logical properties only (Stylelint enforces this), so layouts mirror automatically.
- Arabic uses Noto Sans Arabic, which loads only when Arabic characters are on the page.
- Letter spacing is forced to zero for Arabic (`[lang|='ar']`), because tracking breaks joined letters.
- Numbers, dates and prices are formatted through React Intl for the active locale.
- A vehicle name starts with a year, which moves to the wrong end inside Arabic text. Isolate it wherever it is shown: `<bdi>` in markup (dialog titles, tray, comparison, saved list), U+2068 and U+2069 inside a message.
- Vehicle titles use `dir="auto"`, and stock IDs and prices are wrapped in `LtrIsolate`, so mixed Latin and Arabic text keeps its order.
- Arrow-like icons (`mirrorInRtl`) flip in right-to-left; icons with meaning (heart, check) do not. Pictures of vehicles are moved to the other side, never flipped.

## Storybook

The **Language** toolbar switches stories between English, French, Arabic (right to left) and one fallback language. The **Currency** toolbar switches the demo currency. Every component has a `RightToLeft` story.
