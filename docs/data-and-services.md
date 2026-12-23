# Domain rules, demo data and services

Everything in this page is a demonstration. There is no backend. Vehicles, prices, ports and request references are synthetic, and every request service says so in its result (`isSimulated: true`).

## Domain rules (`src/domain`)

Pure TypeScript with no React. Each rule has table-driven tests next to it.

| Module            | Rule                                                                                                                                                                                                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `stockId.ts`      | A stock ID is the identity of a vehicle. Canonical forms are `STK` plus six digits and `CCD-` plus six digits. `parseStockId` trims spaces, uppercases and accepts a missing `CCD` hyphen. Names and list positions are never identities.                                                        |
| `price.ts`        | A price is known, discounted, on request or unknown. `validatePrice` rejects zero, negative and fractional amounts, and a previous price that is not higher. `toDisplayPrice` converts with the active currency and falls back to "unavailable" instead of showing a wrong 0.                    |
| `currency.ts`     | Conversion from US dollars rounds to each currency's step and never turns a positive price into 0.                                                                                                                                                                                               |
| `compare.ts`      | Up to three vehicles. Adding a fourth returns `limitReached` and leaves the selection unchanged.                                                                                                                                                                                                 |
| `wishlist.ts`     | Saving toggles by stock ID and returns a new set.                                                                                                                                                                                                                                                |
| `destinations.ts` | A port must belong to the chosen country. Changing the country clears an incompatible port and says so (`portCleared`).                                                                                                                                                                          |
| `contact.ts`      | Contact details for a request: name and email are required; a phone or WhatsApp reply needs a phone country and 6 to 15 digits, typed in any script, with an optional extension. Holds the length limits. `cleanContact` gives the values that are checked and sent. Returns field-level issues. |
| `budget.ts`       | The lowest and highest sourcing budget, 1 to 10,000,000 US dollars, in any currency.                                                                                                                                                                                                             |
| `text.ts`         | Removes control characters and direction overrides, keeps the spelling of every language, and counts characters.                                                                                                                                                                                 |
| `digits.ts`       | Numbers as people type them: digits of any script (for example Arabic) and thousands separators (`15,000`, `1,50,000`). An ambiguous value such as `15.5` is rejected instead of guessed.                                                                                                        |
| `filters.ts`      | Drawer filter values (fuel, transmission, colour, steering, discount bands, mileage) and their matching rules.                                                                                                                                                                                   |
| `ranges.ts`       | Year, price and mileage ranges must be whole numbers inside their bounds, and "from" may not exceed "to" (reported on the "to" field).                                                                                                                                                           |
| `vehicle.ts`      | Vehicle types, the display title, status precedence (unavailable, reserved, price reduced, new arrival, in stock) and duplicate stock ID detection.                                                                                                                                              |

## Demo data (`src/data`)

- `vehicles.ts`: 16 synthetic vehicles. `STK165047` (2024 Suzuki Swift Hybrid) is the primary demo vehicle.
- `edgeCases.ts`: named fixtures for the cases every component must handle: discounted, price on request, reserved, unavailable, missing photo, long title, and two vehicles with the same display name but different stock IDs.
- `collections.ts`: Latest arrivals, Premium and Recommended, as lists of stock IDs.
- `destinations.ts`: five example countries and their ports. Sri Lanka is one example among several, not the product's scope.
- `contactCountries.ts`: 245 countries and territories offered for a phone number. See [Phone countries](#phone-countries).
- `currencies.ts`: demonstration exchange rates and rounding steps. They are not live rates.
- `photos.ts` and `photos/`: the optimised pictures: photographs of seven vehicles and one ship, and two hero pictures made with AI. The colours of the photographed demo vehicles match their photographs.
- `imageLicences.ts`: the register of licensed photographs (source, author, licence, changes). The image credits page is built from it. See [dependencies.md](dependencies.md#assets).

`fixtures.test.ts` checks that every stock ID is canonical and unique, every price is valid, every collection points at real vehicles, every port belongs to a listed country, and every image has a registered licence.

### Phone countries

- **Source**: the calling-code to region map of Google's libphonenumber v9.0.46 (Apache-2.0), restructured into one small table. No package is installed. Non-geographic services such as satellite and freephone codes are left out. Every code was checked against the ITU-T list of assigned E.164 country codes (position on 15 December 2016).
- **Identity**: a region code such as `GB`, never the calling code, because 206 codes serve 245 entries (`+44` is the United Kingdom, Guernsey, Isle of Man and Jersey).
- **Names** come from the browser's locale data, so they follow the interface language.
- **Independence**: the phone country is where the person can be reached. It never changes the delivery destination, and the destination never changes it.
- **Typing a code**: `+94`, `0094` and `94` choose a country when exactly one has the code. A shared code stays a search, so the visitor chooses.
- **Updating**: replace the table from a newer release, update the version in the file header and run the tests.

## Services (`src/services`)

Components never read `src/data` directly. Features call a service interface, so a real API can replace the local adapter later without changing components.

| Interface         | Local adapter              | Operations                                                                                                                                                          |
| ----------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `InventorySource` | `LocalInventorySource`     | `search(query)`, `getByStockId(id)`, `getByStockIds(ids)`, `listCollection(name)`                                                                                   |
| `QuoteService`    | `SimulatedQuoteService`    | `submit(request)` returns a `DEMO-Q-` reference; rejects a missing port, invalid contact details, a message that is too long, and a general quote without a message |
| `SourcingService` | `SimulatedSourcingService` | `submit(request)` returns a `DEMO-S-` reference; rejects a missing country, invalid contact details, a message that is too long, and a year or budget out of range  |

Search rules: a keyword that is a stock ID, or its six digits when only one vehicle has them, finds that vehicle whatever the filters say, and is reported as `matchedStockId`. Two vehicles with the same digits give no match, so a vehicle is never guessed. Any other keyword is split into words, and each word must be part of the make, model or variant, or be the whole year, so every title shown on a card finds its vehicle and "2021 Toyota" finds only 2021 Toyotas. Digits of any script are read. `describeInventorySourceContract` checks these rules on every source. Filters cover make, body type, year range, price range and the drawer filters (fuel, transmission, mileage, colour, steering, discount, source country, stock location). Results are paged 12 at a time; a page past the end returns the last page. Sorting puts "price on request" and unknown prices last. An invalid range throws `InventoryError` with the code `invalidQuery`.

`getByStockIds` loads a comparison or a saved list with one request. Each ID is in exactly one list of the answer: `vehicles` (in the order asked for), `missing` (not listed any more) or `failed` (not loaded this time). It rejects only when nothing could be loaded. The local adapter never fills `failed`.

### Why a request failed

`submit` rejects with a `RequestError`. Its code decides what the form says and offers:

| Code                  | Meaning                                                             | The form offers                                                     |
| --------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `unavailable`         | The service says that it did not accept the request                 | Try again                                                           |
| `unconfirmed`         | No usable answer, so the request may have arrived                   | Try again, with a warning that the request may be received twice    |
| `rateLimited`         | Too many requests                                                   | Try again after a pause                                             |
| `vehicleNotAvailable` | The vehicle can no longer be quoted                                 | A similar car or a general quote                                    |
| `invalidRequest`      | Some details were refused; `fields` names them when the service can | Links to the refused fields, each marked until its value is changed |

An error of any other kind counts as `unconfirmed`. The local services only use `invalidRequest` and `unavailable`; the other codes are tested with test services and shown in the stories.

### Simulation options

Every adapter takes `simulation: { latencyMs, failures, failOperations }`:

- `latencyMs` adds a fixed, deterministic delay.
- `failures` makes the next N calls fail with an `unavailable` error, then succeed, so retry flows can be tested.
- `failOperations` limits failures to the named operations.

Every operation takes an optional `AbortSignal`. An aborted call rejects with an `AbortError` and does not resolve later.

### Contract tests

`src/test/inventorySourceContract.ts` defines the behaviour every `InventorySource` must have. Run it against any new adapter:

```ts
describeInventorySourceContract('MyApiInventorySource', () => new MyApiInventorySource());
```
