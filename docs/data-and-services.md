# Domain rules, demo data and services

Everything in this page is a demonstration. There is no backend. Vehicles, prices, ports and request references are synthetic, and every request service says so in its result (`isSimulated: true`).

## Domain rules (`src/domain`)

Pure TypeScript with no React. Each rule has table-driven tests next to it.

| Module            | Rule                                                                                                                                                                                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stockId.ts`      | A stock ID is the identity of a vehicle. Canonical forms are `STK` plus six digits and `CCD-` plus six digits. `parseStockId` trims spaces, uppercases and accepts a missing `CCD` hyphen. Names and list positions are never identities.                                     |
| `price.ts`        | A price is known, discounted, on request or unknown. `validatePrice` rejects zero, negative and fractional amounts, and a previous price that is not higher. `toDisplayPrice` converts with the active currency and falls back to "unavailable" instead of showing a wrong 0. |
| `currency.ts`     | Conversion from US dollars rounds to each currency's step and never turns a positive price into 0.                                                                                                                                                                            |
| `compare.ts`      | Up to three vehicles. Adding a fourth returns `limitReached` and leaves the selection unchanged.                                                                                                                                                                              |
| `wishlist.ts`     | Saving toggles by stock ID and returns a new set.                                                                                                                                                                                                                             |
| `destinations.ts` | A port must belong to the chosen country. Changing the country clears an incompatible port and says so (`portCleared`).                                                                                                                                                       |
| `ranges.ts`       | Year, price and mileage ranges must be whole numbers inside their bounds, and "from" may not exceed "to" (reported on the "to" field).                                                                                                                                        |
| `vehicle.ts`      | Vehicle types, the display title, status precedence (unavailable, reserved, price reduced, new arrival, in stock) and duplicate stock ID detection.                                                                                                                           |

## Demo data (`src/data`)

- `vehicles.ts`: 16 synthetic vehicles. `STK165047` (2024 Suzuki Swift Hybrid) is the primary demo vehicle.
- `edgeCases.ts`: named fixtures for the cases every component must handle: discounted, price on request, reserved, unavailable, missing photo, long title, and two vehicles with the same display name but different stock IDs.
- `collections.ts`: Latest arrivals, Premium and Recommended, as lists of stock IDs.
- `destinations.ts`: five example countries and their ports. Sri Lanka is one example among several, not the product's scope.
- `currencies.ts`: demonstration exchange rates and rounding steps. They are not live rates.
- `imageLicences.ts`: the register of licensed vehicle photos. It is empty, so every vehicle currently shows the "photo unavailable" state. See [dependencies.md](dependencies.md#assets).

`fixtures.test.ts` checks that every stock ID is canonical and unique, every price is valid, every collection points at real vehicles, every port belongs to a listed country, and every image has a registered licence.

## Services (`src/services`)

Components never read `src/data` directly. Features call a service interface, so a real API can replace the local adapter later without changing components.

| Interface         | Local adapter              | Operations                                                  |
| ----------------- | -------------------------- | ----------------------------------------------------------- |
| `InventorySource` | `LocalInventorySource`     | `search(query)`, `getByStockId(id)`, `listCollection(name)` |
| `QuoteService`    | `SimulatedQuoteService`    | `submit(request)` returns a `DEMO-Q-` reference             |
| `SourcingService` | `SimulatedSourcingService` | `submit(request)` returns a `DEMO-S-` reference             |

Search rules: an exact stock ID match comes first and is reported as `matchedStockId`. Keywords match whole words of make, model and variant. Filters cover make, body type, year range and price range. Sorting puts "price on request" and unknown prices last. An invalid range throws `InventoryError` with the code `invalidQuery`.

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
