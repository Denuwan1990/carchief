# Search engines: from this demonstration to a public site

**This is a proposal. Nothing in the plan for a public site is built.** The demonstration has invented vehicles, so it asks search engines not to list it (see [security.md](security.md#search-engines)).

## Demonstration and production

| Topic           | Demonstration                                   | Public site                                                   |
| --------------- | ----------------------------------------------- | ------------------------------------------------------------- |
| Indexing        | `noindex` in the HTML of every page             | Only chosen routes, without the tag                           |
| robots.txt      | Open, so that the tag can be read               | Blocks only what must not be crawled; names the sitemap       |
| Canonical links | None                                            | Full address on the verified domain                           |
| Metadata        | A title for each page, search and vehicle quote | Title, description and sharing preview per route and language |
| Structured data | None                                            | From real stock, only for what the page shows                 |
| Sitemap         | None                                            | From the inventory; indexable addresses only                  |
| Rendering       | In the browser                                  | Fixed pages at build time, stock pages on a server            |
| Status codes    | 200 for every page address                      | 200, 301, 404 and 410                                         |

## Routes

| Route                                          | In search  | Rule                                                                                                                                                               |
| ---------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`, `/find-a-car`, `/guides`, `/guides/*`     | Yes        | After business review of the content                                                                                                                               |
| `/stock`, `/stock?page=n`                      | Yes        | Each page is its own canonical, never page 1                                                                                                                       |
| `/stock/make/toyota`, `…/toyota/corolla`       | Yes        | Only with enough stock, and an own title and introduction                                                                                                          |
| `/stock/STK165047`                             | Yes        | One page for each vehicle                                                                                                                                          |
| Other filters, sort order, keyword             | No         | `noindex` at first, as few of these addresses are linked. If logs show wasted crawling, replace it with a robots.txt block, the usual advice of Google for filters |
| `/info/*`                                      | One by one | When the content is real. The six old addresses there become 301                                                                                                   |
| Unknown address                                | No         | 404                                                                                                                                                                |
| `/quote`, account, saved and compared vehicles | No         | Forms and personal pages; sign-in protects personal data                                                                                                           |
| Today's `/?make=…` and `/?browse=all`          | No         | 301 to the same search under `/stock`                                                                                                                              |

Never use a robots.txt block and `noindex` for the same address: a blocked page cannot show its tag. Filters stay form controls, not links, so few filter addresses are ever found.

## Languages

- One address for each language: English at the root, `/fr/` and `/ar/`. Today one address serves all three.
- Every version lists all versions and itself with `hreflang`, plus `x-default`, and is its own canonical.
- Only complete, reviewed translations get an address. No redirect by browser language or location: offer a link.
- The server sends `lang="ar" dir="rtl"` for Arabic.

## Rendering without replacing the stack

React Router, already in use, has a framework mode built on Vite. It can pre-render some pages at build time and render others on a server.

A trial with a separate test entry rendered six addresses on Node without a change to the components. The guide pages and the sourcing page held their text. The homepage and the stock list had no vehicles, and the quote page for a vehicle had no form, because stock loads after the page appears. Starting the page in the browser from that HTML was not tried.

1. Give results and vehicles their own routes, and take the language from the address.
2. Adopt framework mode and pre-render the fixed pages.
3. Load stock in route loaders through the existing `InventorySource`, and render those routes on a server.
4. Adapt the content policy: framework mode adds inline scripts, so each response needs a nonce, and pre-rendered pages need hashes. Do not allow `unsafe-inline`.

## Life of a vehicle page

| State                    | Status                 | In search            | Sitemap | Offer data           |
| ------------------------ | ---------------------- | -------------------- | ------- | -------------------- |
| Available                | 200                    | Yes                  | Yes     | In stock, true price |
| Reserved                 | 200                    | Yes                  | Yes     | Not "in stock"       |
| Sold, with similar cars  | 200 for an agreed time | Yes, until that date | No      | Sold out             |
| After that time          | 404 or 410             | No                   | No      | None                 |
| Listed again, new number | 301 to the new page    | New page only        | New     | New                  |

A removed car never redirects to the homepage; search engines treat that as an error page. A price on request has no offer data. How long a sold car stays is a business decision.

## Who owns what

| Area                                   | Owner                 | Done when                                                                |
| -------------------------------------- | --------------------- | ------------------------------------------------------------------------ |
| Domain, HTTPS, redirects, status codes | Platform              | An unknown address gives 404, an old one 301                             |
| Routes, metadata, rendering            | Frontend              | The first HTML holds title, heading, text, canonical and language links  |
| Speed and pictures                     | Frontend and platform | LCP 2.5 s, INP 200 ms and CLS 0.1 or better for 75% of real phone visits |
| Stock feed, sitemap, sold cars         | Backend               | The sitemap holds only canonical addresses with status 200               |
| Guides, make pages, French and Arabic  | Content and reviewers | A named owner and a signed review for each page                          |
| Search Console, analytics, consent     | Marketing and privacy | Domain verified, consent recorded                                        |

At launch, `noindex` leaves the public routes in one reviewed change, together with the domain, canonical links and sitemap. Test sites stay behind access control.
