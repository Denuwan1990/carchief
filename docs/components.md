# Component library

The library lives in `src/ui` (generic) and `src/automotive` (vehicle-specific). Storybook is the reference for every component: purpose, props, variants, states, keyboard behaviour, right-to-left and narrow-screen examples. Run `npm run storybook`.

## Using the library

```tsx
import { Button, Dialog, TextField } from '@/ui';
import { VehicleCard } from '@/automotive';
```

- Import from the public entries only. Deep imports such as `@/ui/primitives/Button` are rejected by ESLint outside the library.
- Components take every visible and accessible text as props. They contain no English strings, so the caller passes translated messages.
- Styling is CSS Modules plus design tokens. Pass `className` only for layout (placement, spacing), not to restyle a component.
- Optional props accept `undefined` (`exactOptionalPropertyTypes` is on), so a wrapper can pass its own optional props through.

## Generic library (`@/ui`)

### Primitives

| Component                                                                    | Purpose                                                                                                                     | Built on                            |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `Button`                                                                     | Primary, secondary, outline and text actions in three sizes, with icons, pending, unavailable (focusable) and toggle states | React Aria `Button`, `ToggleButton` |
| `IconButton`                                                                 | Square icon-only action with a required accessible name, solid, ghost or on-photo                                           | React Aria `Button`, `ToggleButton` |
| `Icon`                                                                       | Lucide icon at 16, 20, 24 or 32 px; decorative unless `label` is set; optional right-to-left mirroring                      | `lucide-react`                      |
| `TextField`                                                                  | Labelled text input or text area with description, error, required marker and direction control                             | native `input`, `textarea`          |
| `Select`                                                                     | Native select, stacked or inline label                                                                                      | native `select`                     |
| `Checkbox`, `CheckboxGroup`                                                  | Single checkbox and a fieldset of checkboxes                                                                                | native inputs                       |
| `FieldLabel`, `FieldLegend`, `FieldDescription`, `FieldError`, `useFieldIds` | Building blocks that keep labels, descriptions and errors associated                                                        | native elements                     |
| `Badge`                                                                      | Short status text with an optional icon in six tones                                                                        | `span`                              |
| `Skeleton`                                                                   | Loading placeholder (block, text, circle), hidden from assistive technology                                                 | `span`                              |
| `Container`                                                                  | Page-width wrapper with the layout margin                                                                                   | `div` or landmark                   |
| `Surface`                                                                    | Light or dark area; components inside adapt their colours and focus ring                                                    | `data-surface`                      |
| `VisuallyHidden`, `LtrIsolate`                                               | Screen-reader-only text, and left-to-right isolation for stock IDs and numbers in Arabic                                    | `span`, `bdi`                       |

### Composites

| Component                  | Purpose                                                                                                                             | Built on                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `Dialog`                   | Modal dialog or side drawer (`variant="drawer"`) with title, focus containment, Escape and focus return                             | React Aria `Modal`, `Dialog`                                   |
| `Combobox`                 | Text input with a filtered list of suggestions, optional free text                                                                  | React Aria `ComboBox`                                          |
| `Toast`, `ToastRegion`     | Non-blocking confirmations with an optional action and dismiss button; timers pause on hover and focus, errors stay until dismissed | Library code (React Aria's toast API is still marked unstable) |
| `Alert`                    | Inline message in four tones with an optional heading                                                                               | `div`                                                          |
| `ErrorSummary`             | List of form errors that links to each field, focused after a failed submit                                                         | `div` with links                                               |
| `EmptyState`, `ErrorState` | What to show when a list is empty or failed to load, with next actions or a retry                                                   | `div`                                                          |
| `ImageWithFallback`        | Responsive image that reserves its aspect ratio and shows a labelled fallback when missing or broken                                | `img`                                                          |
| `CardGrid`, `CardGridItem` | Named list of cards, 1 to 4 per row, equal heights                                                                                  | `ul`, `li`                                                     |
| `LiveRegion`               | Always-present status region for announcements                                                                                      | `role="status"`                                                |
| `SkipLink`                 | "Skip to main content" link, the first focus stop                                                                                   | `a`                                                            |

## Automotive library (`@/automotive`)

| Component               | Purpose                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VehicleCard`           | One vehicle: photo or fallback, status, save, title, stock ID, key specifications, price, optional estimate, compare                                                |
| `VehicleCardSkeleton`   | Loading placeholder with the card's proportions                                                                                                                     |
| `VehicleGrid`           | Responsive list of cards with a loading state, keyed by stock ID                                                                                                    |
| `VehiclePrice`          | Price, discounted price (previous price struck through and named for screen readers), or a message such as "Price on request"                                       |
| `VehicleStatusBadge`    | In stock, new arrival, price reduced, reserved or unavailable, with icon and text                                                                                   |
| `VehicleSpecifications` | Description list of mileage, fuel, transmission and engine                                                                                                          |
| `WishlistButton`        | Save toggle (heart), named with the vehicle title and stock ID                                                                                                      |
| `CompareButton`         | Compare toggle; when the comparison is full it becomes unavailable but stays focusable, with the limit as its description; a compared vehicle can always be removed |
| `DemoLabel`             | Marks demonstration content                                                                                                                                         |

### One card everywhere

`VehicleCard` is the only vehicle card. Latest arrivals, the premium collection (on a dark `Surface`, `layout="premium"`), recommended vehicles and search results all render it through `VehicleCollectionGrid` in `src/features/vehicle-collection`. That component connects cards to the wishlist, comparison, language and currency owners. Storybook shows the four contexts together under **Patterns / Vehicle collections**.

### Identity rule

Saved and compared state is keyed by stock ID. Cards are keyed by stock ID, never by list position or display name. Two vehicles can share a name ("2021 Toyota Sienta G"), so every save and compare button also names the stock ID.

`src/features/vehicle-collection/sameNameRegression.test.tsx` saves the second of two same-name vehicles, reverses the list and checks that only that vehicle stays saved; it does the same for comparison. It was written before the card and fails if identity is taken from the name or the position.

## Writing a new component

1. Write the test first (`Name.test.tsx`, query by role and name).
2. Add the component in `primitives` or `composites` (or `automotive`), with `index.ts` and a CSS Module that uses tokens only.
3. Add stories with `tags: ['autodocs']`, a component description, every state, a `RightToLeft` story (`globals: { locale: 'ar' }`) and a 320 px story (`viewport.defaultViewport: 'reflow320'`). Axe runs on every story.
4. Export it from `src/ui/index.ts` or `src/automotive/index.ts`.
5. Run `npm run verify`.
