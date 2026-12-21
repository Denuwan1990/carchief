# Localisation and right-to-left support

## Languages

| Kind                          | Languages                                                        | Behaviour                                                                                           |
| ----------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Complete catalogue            | English (`en`), French (`fr`), Arabic (`ar`, right to left)      | Interface fully translated                                                                          |
| Offered with English fallback | Spanish, Portuguese, German, Russian, Swahili, Japanese, Chinese | Content stays in English (`lang="en"`), and a status message says the language is not available yet |

The French and Arabic catalogues for the foundation strings are first drafts. They need review by a fluent speaker before release.

## Writing messages

- Declare messages with `defineMessages` from `react-intl`, with an `id` and an English `defaultMessage`. Use the typed form, for example `defineMessages<{ greeting: { name: string } }>(...)`, when a message has placeholders.
- Run `npm run i18n:extract` after adding or changing messages, then add the French and Arabic translations.
- `npm run i18n:check` fails if `en.json` is stale, or if a translation is missing a key, has an extra key, or changes the placeholders or ICU structure.
- ESLint rejects literal strings in JSX outside tests, stories and the Storybook token docs.
- Brand names and stock IDs are not translated. Wrap stock IDs as `<bdi dir="ltr">` so they keep their order in right-to-left text.

## Right-to-left

- CSS uses logical properties only (Stylelint enforces this), so layouts mirror automatically.
- Arabic uses Noto Sans Arabic, which loads only when Arabic characters are on the page.
- Letter spacing is forced to zero for Arabic (`[lang|='ar']`), because tracking breaks joined letters.
- Numbers, dates and prices are formatted through React Intl for the active locale.

## Storybook

The **Language** toolbar switches stories between English, French, Arabic (right to left) and one fallback language.
