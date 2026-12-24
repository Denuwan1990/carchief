# Homepage

The homepage serves two journeys: a buyer who already knows a stock ID (search it, choose a destination port, compare) and a first-time buyer who needs guidance (how it works, custom sourcing). The data is synthetic and nothing is sent to a real service.

## Composition

`src/pages/HomePage` composes sections from `src/sections` in this order:

1. Hero with the joined search panel (`HeroSearch`). The hero rotates three stories; the search panel never rotates.
2. Latest arrivals (`CollectionSection kind="latestArrivals"`)
3. Custom sourcing prompt (`CustomSourcing`)
4. Explore vehicles: tabs by make, body type, price, discount and source country; every tile is a search link with its count (`ExploreVehicles`)
5. Premium Collection, on a dark surface
6. Recommended vehicles
7. How it works: five steps (`HowItWorks`)
8. From Japan to your port: port choice bound to the shared destination, with a schematic route map that highlights it (`ShippingSection`, `ShippingRouteMap`)
9. Why choose CarChief (`WhyChoose`)
10. About links (`AboutLinks`)

The layout route (`src/app/AppLayout.tsx`) adds the skip link, announcement bar, header, footer and the comparison tray around every page. When search results are applied, `SearchResultsSection` appears directly under the search panel.

Every collection renders `VehicleCard` through `VehicleCollectionGrid`, so loading, empty, error and retry states are the same everywhere.

## Header

From 80em the header has two rows: a utility row (destination, language and currency, help, sign in, register) and a main row (wordmark, Inventory, Explore and Support menus, Compare, Search, Saved). Below 80em the menus move into a drawer, with a Compare entry that shows the count and moves focus to the comparison tray, and the destination gets its own full-width bar. From 48em Saved and Help show short labels beside their icons; below 48em Help lives in the drawer. Menus are disclosure panels of ordinary links.

## Search and the URL

The applied search lives in the URL query, so it survives reload, Back and Forward, and can be shared.

| Key                                          | Meaning                                    |
| -------------------------------------------- | ------------------------------------------ |
| `q`                                          | Stock ID, make or model text               |
| `make`, `model`, `body`                      | Exact filters                              |
| `yearFrom`, `yearTo`                         | Year range                                 |
| `priceMin`, `priceMax`                       | Price range in USD                         |
| `sort`                                       | Sort order                                 |
| `fuel`, `transmission`, `colour`, `steering` | More filters choices (repeatable)          |
| `mileageMax`                                 | Maximum mileage in km                      |
| `discount`                                   | Discount band                              |
| `source`, `location`                         | Source country, stock location (ISO codes) |
| `page`                                       | Results page (from 2)                      |
| `browse=all`                                 | All stock with no filters                  |

- `searchCodec.ts` parses and serialises the query. Wrong values of search keys, duplicates, out-of-range or inverted ranges are dropped, and the page shows a notice that says how many values were removed. Keys that are not part of the search are dropped without a notice.
- A stock ID search is an exact lookup, so the address and the fields drop every filter and the page number that it would ignore. The sort order stays. An old link that holds both is corrected without a notice, because none of its values was wrong. Back restores the earlier search with its filters.
- **Campaign parameters** (`utm_*`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`) stay in the address of the landing page, after the search, so an analytics script can read them there. They are never part of the search, never shown and never used as settings, and the next search or page has a clean address. A correction of the landing address, such as a page past the end, keeps them. A canonical link must leave them out, so that search engines see one address for each search.
- The keyword holds up to 100 characters, enough for the longest vehicle title.
- The year lists end at next year by the visitor's clock (`latestVehicleYear`), because a new model year goes on sale early. The search, its address and Find a car for me share this rule. When the visitor's clock is behind, the search still offers every year in stock.
- Submitting a search pushes a history entry. A link that is not in canonical form is replaced, so Back never returns to the invalid version.
- The search panel uses two rows of fields at every width, then Search, so chosen values such as "USD 100K" and the keyword example stay readable in every language. Below 64em the keyword has a row of its own. `search-layout.spec.ts` checks it at 768, 1024, 1280 and 1440 in English, French and Arabic.
- The search panel keeps a draft. Fields change only the draft; Search applies it. Search checks the year and price ranges first: an inverted range shows an error on the field, focus moves to the first invalid field, and the applied search stays unchanged.
- `useGuardedRequest` aborts the previous request and ignores any response that is not the latest, so an older request that finishes last cannot overwrite newer results. A test covers that order.
- Nothing personal goes in the URL. The destination is not part of the query.
- **More filters** is a drawer with fuel, transmission, mileage, colour, steering, discount, source country and stock location. Choices stay in a draft; the action button shows the live count ("Show 4 vehicles"), Cancel or Escape keeps the current search, and Clear filters empties the draft. Each applied value is a removable chip.
- **Pages**: results show 12 at a time with page links. Changing page replaces nothing else in the search and moves focus to the results heading.
- **Back and Forward** restore the scroll position of each history entry; a new navigation starts at the top.

## Shared state

- **Destination**: one country and port for the visit, chosen in the header, the shipping section or a request form. Cards show a shipping line for the chosen port.
- **Saved vehicles** and **comparison**: keyed by stock ID. The comparison holds three vehicles at most; when it is full, the tray shows the limit once and Compare on other cards becomes unavailable but stays focusable.
- Saved and compared vehicles are kept in this browser tab's session storage, as stock IDs only, so a reload in the same tab restores them. Closing the tab clears them. On load, only stock IDs that exist in the inventory are restored, the comparison is cut to three, and corrupted, unknown or blocked storage starts empty without an error.
- Language, currency, destination country and port are kept the same way, for the same tab. A value that is damaged, unsupported or does not belong together (a port of another country) is ignored and the default is used.
- Nothing personal is stored and nothing is sent to a server. An unsent request stays in memory only while the page is open; see [journeys.md](journeys.md#unsent-drafts). The privacy and cookies pages say so.
- **Production recommendation**: once visitors can sign in, keep saved and compared vehicles on the server against the account, so they follow the visitor across devices. Session storage stays the signed-out fallback; local storage is not used.
- **Vehicles that cannot be loaded**: the comparison and the saved list keep every vehicle that arrived. One that failed keeps its row and stock ID, with one **Try again** for the list. One that is not listed any more says so and can be removed. The list says that it is empty only when nothing is chosen.
- **Clear all** in the comparison tray shows a toast with **Undo**. Focus moves to Undo because the tray that held it disappears. Undo restores the cleared vehicles after any compared since, without duplicates and within three, and focus returns to the tray. The toast stays until it is used or dismissed.

- **An emptied comparison**: removing a vehicle in the dialog moves focus to the next vehicle, or to the dialog when none is left. Closing the empty dialog, or leaving it with browser Back, shows the same **Undo**, with focus on it, and brings back everything that was compared when the dialog opened.
- **Next step**: the first row of the comparison links each vehicle in stock to its quote, and a reserved or unavailable one to a similar car. Titles in the comparison and in the saved list open the vehicle preview, so a quote is at most two actions away. What the header or the tray opened closes when the visitor goes to another page.

## Search shortcuts and collections

- One Enter in the keyword field searches the typed text, although the suggestions are open. With a highlighted suggestion, Enter chooses it.
- Choosing an exact stock ID suggestion runs the search at once, with one history entry; make, model and keyword suggestions still wait for Search.
- **Clear search** on the results ends the search on the same page and puts focus in the empty search field.
- On phones each homepage collection shows four vehicles first, then **Show N more vehicles**. It reveals the rest in place (no carousel) and moves focus to the first new card. Selections are unaffected. Tablets and desktops show the whole collection; search results are never shortened.

## Vehicle preview

Selecting a vehicle title in a collection, the results, the saved list or the comparison, or the photo area of a card, opens a compact preview dialog: photo or fallback, status, every detail, save and compare (from a card), price, and **Request a quote**. A reserved or unavailable vehicle offers **Find a similar car** and **Request a general quote** instead. Focus returns to the title when the dialog closes. The full vehicle page is a later phase.

## Journeys and interim pages

The quote, Find a car for me and guide pages are described in [journeys.md](journeys.md). Journeys that a later version builds (accounts, payments and similar) open `/info/:slug`, a page with the journey's title, a "Not available in this demonstration" notice, and links back home and to all stock. Unknown slugs show the not-found page. The list is in `src/sections/infoPages.ts`.

## Images

Seven vehicles have a photograph of the same model. Each card carries a visible "Representative photo" label, and the preview and the quote page add "The photo shows the same model, not this vehicle" with a link to the credits. Every other vehicle shows the labelled "Photo not available" state, and `CCD-104420` keeps it on purpose.

- Files are local AVIF and WebP at 400 and 800 pixels wide (cards, 4:3), with `srcset`, `sizes` and a reserved ratio, loaded lazily.
- From 48em, hero slides 1 and 2 show pictures of vehicles made with AI for the prototype, and slide 3 shows a photograph of a car carrier. On wide screens the pictures move up inside the hero, so the wheels and the hull stay in view. All three are decorative and carry a visible label saying that they are illustrations.
- Slide 1 is on screen first, so its picture loads at once with high priority. The other two load with low priority. Phones show the words only and download none of the pictures.
- The `<img>` of a hero picture holds one transparent pixel and every real file is in a `<source>`. Safari starts to download the plain image before React has placed it beside its sources, which cost an extra file on every visit.
- In Arabic the vehicle pictures move to the other side but are never flipped, because a mirrored car would show the steering wheel on the wrong side.
- The shipping route map is an original drawing. Each hero slide also has a drawing, shown when its picture cannot load.
- Credits, licences and changes are listed at `/info/image-credits`. Its links to other sites open in a new tab, so an unsent request in this tab is not lost.
