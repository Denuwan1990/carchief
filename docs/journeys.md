# Journeys

CarChief serves buyers anywhere. The demonstration uses Sri Lanka and the port of Hambantota as one example destination; every list of countries and ports is an example, not the product's scope. By default, all requests go to local simulated services: nothing is sent and nothing is stored. In HTTP mode they go to a mock API on the same computer, and the pages say so ([api-integration.md](api-integration.md)).

## J1: stock quote

For a buyer who knows the vehicle.

1. Search `STK165047` in the hero search (or open `/?q=STK165047`). An exact stock ID match comes first.
2. Select the vehicle title to open the **preview**: photo or fallback, status, every detail, save and compare, price.
3. **Request a quote** opens `/quote?stock=STK165047`. The page shows the vehicle, the delivery destination (country and a compatible port; choosing it here also updates the rest of the site) and the contact details.
4. **Send quote request**. While sending, the button is busy and a second press does nothing. The confirmation takes focus and shows the stock ID, the port and a `DEMO-Q-` reference.

States:

| State                       | Behaviour                                                                                                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading the vehicle         | Skeleton, then the form                                                                                                                                                                                                              |
| Vehicle not loaded          | "We could not load this vehicle" with **Try again**, and the general quote form below it. It never says that the stock ID is unknown. After a successful retry, focus moves to the page heading                                      |
| Unknown stock ID            | Notice, then the general quote form                                                                                                                                                                                                  |
| Text that is not a stock ID | A notice that the stock ID in the link is not valid, without the text, then the general quote form. A blank value is a general quote                                                                                                 |
| Reserved or unavailable     | Warning with **Find a similar car** (prefilled sourcing) and **Request a general quote**; no stock quote. This is demonstration behaviour, not a confirmed business rule                                                             |
| Missing or invalid input    | Error summary that links to each field; the first invalid field is named                                                                                                                                                             |
| Send failed                 | A message beside the send button says what happened and what can help; every value stays. See [Why a request failed](data-and-services.md#why-a-request-failed). Trying again checks the form first, the same way as the send button |
| Sent                        | Focused confirmation with the demonstration reference and links to all stock and to "What a price includes". It keeps the vehicle, destination and details as they were sent, even if the visitor changes the destination later      |

## General quote

`/quote` without a stock ID: the same destination and contact fields plus a required "What would you like a quote for?" message.

## J2: Find a car for me

For a first-time buyer who has not found the car. Entry points: the header and footer, the hero, the sourcing prompt, an empty search result and the guides. `/find-a-car` accepts `make`, `model` and `body` to prefill the wish (an unknown body type is ignored).

- Wish: make, model, body type, year from and to, maximum budget in the chosen currency. All optional; the year range is validated, and a budget must be worth 1 to 10,000,000 US dollars.
- Destination: a country is required, a port is optional.
- Contact: the same fields as the quote. The contact country (phone calling code) is independent of the destination.
- The confirmation shows the wish, the place and a `DEMO-S-` reference.

## Before sending

Both forms say above the send button that this is a demonstration and that nothing is sent. The confirmation says it again. Other words exist for a test server and a live service; see [Where a request goes](data-and-services.md#where-a-request-goes).

## Contact fields

Name and email are required. "How should we reply?" offers email, WhatsApp and phone; WhatsApp and phone need a phone country and a number of 6 to 15 digits, with an optional extension. A text that is too long stays in the field with a message that names the limit (see [security.md](security.md#field-limits)). Fields use `autocomplete` (name, email, tel-country-code, tel-national). Values are never added to the URL or stored.

## Unsent drafts

A half-filled request survives a visit to another page and browser Back.

- It is held in memory above the routes, never in session storage, local storage or the URL.
- Every stock ID has its own draft, separate from the general quote and from Find a car for me.
- When a draft comes back, a note says so. If it was already sent without a final answer, the note says that instead of calling it unsent. Reload, closing the tab, a successful send and **Clear draft** remove it. Clear draft asks first, because it cannot be undone.
- The note under the form says how long the draft is kept and asks people on a shared device to close the tab when they finish, because Clear draft removes only the draft in front of them.
- The confirmation is a fixed copy of what was sent.

## Guides

`/guides` lists four short, neutral guides: how to buy from abroad, buying at auction, shipping to your port and what a price includes. Each ends with next steps (quote, sourcing, all guides) and a note that rules differ by country. The content is a general demonstration and needs the business to confirm it before release.

## Old addresses

`/info/request-quote`, `/info/find-a-car`, `/info/how-to-buy`, `/info/shipping-guide`, `/info/price-includes` and `/info/guides` redirect to the new pages, so old links keep working.
