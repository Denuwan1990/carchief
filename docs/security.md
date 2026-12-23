# Security

What the front end does, what it prepares for a host, and what only a server can do. There is no production server, account, payment or deployment in this project, so nothing here is active in production. The mock API is a test tool for one computer; its limits are in [api-integration.md](api-integration.md#limits-of-the-mock).

## Rules in the code

- **Text is rendered by React**, which escapes it. Raw HTML (`dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`) is refused by ESLint.
- **An address is not trusted.** The search is read against fixed lists. The quote page names a stock ID only when it parses, and never repeats other text. A malformed fragment (`#%`) is ignored.
- **Hidden characters are removed** from text in an address and from what a form sends: control characters and direction overrides, which can show text in another order (`domain/text.ts`). Joiners and marks that languages need stay.
- **A page that fails stays inside the page frame**, so the header, the footer and unsent drafts are kept.
- **Personal details stay in memory.** They are never in an address, in storage or in a request to another host. In HTTP mode they are sent once, in the body of a request to the same origin.
- **An answer is not trusted.** The HTTP client checks status, type and content of every answer. A picture address must be `https` or on the same origin. No text of a server reaches the page or a log.
- **No cookies are sent** by the HTTP client, and it follows no redirect.

## Field limits

One definition, in `domain/contact.ts` and `domain/budget.ts`. The forms and both request services use it.

| Field   | Limit                                                             |
| ------- | ----------------------------------------------------------------- |
| Name    | 100 characters                                                    |
| Email   | 254 characters, one `@`, a domain with a dot                      |
| Phone   | 32 characters, 6 to 15 digits, with an optional extension after # |
| Message | 2,000 characters                                                  |
| Budget  | 1 to 10,000,000 US dollars, shown in the chosen currency          |

Lengths count characters (code points) after cleaning, as an OpenAPI `maxLength` does. The fields have no `maxlength` attribute, because a browser would cut pasted text without saying so. The error names the limit and the text stays. The limits for name and message, and the highest budget, are choices that a business can change.

## Response headers

`security-headers.ts` holds the list. `vite preview` sends it, so the browser tests run under it (only the contrast test of the hero pictures switches the policy off, because it adds a style of its own), and `tests/e2e/fixtures.ts` fails a test on any violation of the content policy. A host has to set the same headers.

| Header                                  | Purpose                                                         | Set by        |
| --------------------------------------- | --------------------------------------------------------------- | ------------- |
| `Content-Security-Policy`               | Only files of this site run or load; no frame; no inline script | Host          |
| `X-Content-Type-Options`                | A file is used only as its declared type                        | Host          |
| `Referrer-Policy`                       | Another site learns the origin only, not the page address       | Host          |
| `Cross-Origin-Opener-Policy`            | Another site that opened the page cannot control it             | Host          |
| `Permissions-Policy`                    | Camera, microphone and location stay off                        | Host          |
| `Strict-Transport-Security`             | Browsers use HTTPS only. Not in the list: see below             | Host          |
| `Cache-Control: no-store`, CORS headers | For private pages and the API, once they exist                  | Host, backend |

- **Style hash.** The policy allows one inline style, from React Aria, by its hash. After an update of that package, a browser test fails if the hash changed.
- **API.** HTTP mode uses the same origin, so `connect-src 'self'` is enough. An API on another origin needs its address there, and CORS rules on the server.
- **HSTS.** Browsers remember it, so start with a short `max-age`, raise it to a year when all is well, and add subdomains only when every one uses HTTPS.
- **Missing files.** A host that answers every unknown path with `index.html` should still answer 404 for a missing file under `/assets`.

## Search engines

The vehicles are invented, so `index.html` has `<meta name="robots" content="noindex" />`, and every address of the application is served with it.

- **It is a request, not protection.** Search engines that honour it do not list the page. Anyone who has the address can still open it, and other crawlers may ignore it. A private copy belongs behind a sign-in.
- **robots.txt allows crawling on purpose.** A crawler that is blocked cannot read the tag, and a blocked address can still be listed.
- **The application never removes the tag.** A search engine may stop at `noindex` and not run the script. `tests/e2e/indexing.spec.ts` checks the tag before and after rendering.

A host has to serve `robots.txt`, `favicon.ico` and `favicon.svg` as files, not as the application page. For a private copy it should also send `X-Robots-Tag: noindex`, which covers pictures and other files. Do not host the Storybook build openly: its pages have no tag, although it holds a copy of `robots.txt` and the icons. The plan for a public site is in [production-seo.md](production-seo.md).

## Source maps

The normal build has none, because a map holds the whole source. A hidden map is not private either: anyone who knows its address can fetch it. To make one for an error service, build into a folder that is not uploaded:

```sh
npx vite build --sourcemap hidden --outDir ../private-build
```

## What the browser cannot protect

Every check in the browser can be bypassed. A server must check all values again, and it owns sign-in, access rights, protection against forged requests (CSRF), rate limits, spam control, idempotency, safe email headers and exports, logs, and how long personal data is kept.
