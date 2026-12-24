# API integration

How the site works with an API over HTTP, how to run that on one computer, and what connecting a real service takes.

**What this is, and what it is not.** [api/openapi.yaml](api/openapi.yaml) is a **proposed contract**. It is derived from what this site needs. It is not the API of CarChief and nobody at CarChief has agreed it. The server behind it here is a **demonstration mock** for one computer: invented vehicles, requests that are never stored, no sign-in. Both show that the site can move to a real service without changes to its pages.

## Two modes

One setting, `VITE_DATA_SOURCE`, is read when the site is built. Any other value stops the build with an error.

|                                 | `local` (default)                    | `http`                                                     |
| ------------------------------- | ------------------------------------ | ---------------------------------------------------------- |
| Vehicles, filters, destinations | Demonstration data inside the build  | From `/api/v1`, same origin                                |
| Quote and sourcing requests     | Simulated in the browser, never sent | Sent to `/api/v1`; the mock confirms and does not store    |
| What the forms say              | No request will be sent              | A test server receives it; use invented details            |
| First screen                    | At once                              | After the reference data, with a loading and a retry state |
| Output folder                   | `dist/`                              | `dist-http/`                                               |
| In the build                    | No HTTP adapter                      | No demonstration vehicles and no simulated service         |

The pages and components are the same. The words about where a request goes come from the service itself (`requestMode` in the reference data and `isSimulated` in the confirmation), so they always match the service that receives the request.

## Run it

HTTP mode needs two terminals.

```bash
npm run mock-api     # http://127.0.0.1:8787/api/v1
npm run dev:http     # http://localhost:5174
```

| Command                 | What it does                                                           | Port               |
| ----------------------- | ---------------------------------------------------------------------- | ------------------ |
| `npm run dev`           | Site in local mode                                                     | 5173               |
| `npm run mock-api`      | Mock API. `-- --port 8800` takes another port                          | 8787               |
| `npm run dev:http`      | Site in HTTP mode                                                      | 5174               |
| `npm run build`         | Production build, local mode, in `dist/`                               |                    |
| `npm run build:http`    | Production build, HTTP mode, in `dist-http/`                           |                    |
| `npm run preview`       | Serves `dist/`                                                         | 4173               |
| `npm run preview:http`  | Serves `dist-http/`; needs `mock-api`                                  | 4174               |
| `npm run test:api`      | Contract, mock and adapter tests; starts its own servers on free ports |                    |
| `npm run test:e2e`      | Browser tests in local mode                                            | 4173               |
| `npm run test:e2e:http` | Browser tests in HTTP mode; starts its own mock                        | 4174, mock on 8788 |

- A port in use stops the command with a message. Nothing takes another port silently, and nothing stops a program it did not start.
- Vite runs one development server and one preview for a project at a time. Stop `dev` before `dev:http`, and `preview` before `preview:http`.
- For a mock on another port, set the same port for the site: `MOCK_API_PORT=8800 npm run dev:http`. `npm run mock-api` reads the same variable, and `--port` goes before it.
- `dev:http`, `build:http` and `preview:http` set a variable the way macOS and Linux shells do, so they and the scripts that use them (`test:e2e:http`, `verify:full`) do not run in the Windows Command Prompt or PowerShell. On Windows, use WSL. This has not been tested on Windows.

## How it fits together

```mermaid
flowchart LR
  subgraph Browser
    P[Pages and features] --> I[Service interfaces<br/>InventorySource, QuoteService,<br/>SourcingService, ReferenceDataSource]
    I -. local mode .-> L[Local adapters<br/>and demonstration data]
    I -. http mode .-> H[HTTP adapters]
    H --> C[HTTP client<br/>time limits, problem documents]
    H --> D[Decoders<br/>check every answer]
  end
  C -- same origin /api/v1 --> G[Proxy of Vite here,<br/>gateway of the host later]
  G --> M[Mock API<br/>127.0.0.1 only]
  G -. later .-> R[Real service]
```

| Part                                 | Job                                                                                                               |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `src/app/services.ts`                | The only place that chooses a mode. It gives all four services together                                           |
| `src/app/ReferenceDataGate.tsx`      | HTTP mode: loads the reference data first; loading, failure and retry for the whole site                          |
| `src/services/http/httpClient.ts`    | The only place that uses the network. No cookies, no redirects, no repeat by itself, 10 s to read, 20 s to submit |
| `src/services/http/decoders.ts`      | Turn JSON into domain values, or refuse it. Unknown extra fields are ignored                                      |
| `src/services/http/Http*.ts`         | The adapters: one for each service interface                                                                      |
| `src/services/http/requestBodies.ts` | Build the bodies of the two requests                                                                              |
| `tools/mock-api/`                    | The mock. ESLint keeps it out of `src/`                                                                           |

Pages and features know the interfaces only. ESLint refuses an import of `services/http` anywhere but in `src/app/services.ts`, and `tests/architecture` checks that rule. The interfaces are described in [data-and-services.md](data-and-services.md).

## Endpoints

| Method and path           | Used for                                              | Answer                                      |
| ------------------------- | ----------------------------------------------------- | ------------------------------------------- |
| `GET /reference-data`     | Filters with counts, currencies, destinations, once   | 200, or 304 with an `ETag`                  |
| `GET /vehicles`           | Search, filters, sorting, pages, the count in filters | 200 with `items`, `total`, `matchedStockId` |
| `GET /vehicles/batch`     | Comparison and saved vehicles, up to 50 in one call   | 200 with `items` and `missing`              |
| `GET /vehicles/{stockId}` | The vehicle on the quote page                         | 200, or 404 when it is not listed           |
| `GET /collections/{name}` | Homepage lists                                        | 200, also when the list is empty            |
| `POST /quote-requests`    | A quote for one vehicle, or a general quote           | 201 with a reference                        |
| `POST /sourcing-requests` | Find a car for me                                     | 201 with a reference                        |

The mock also serves photographs under `/media/`. That route is not part of the contract, which only says that a picture has an address.

A quote request, with invented details:

```http
POST /api/v1/quote-requests
Content-Type: application/json
Idempotency-Key: 2f1c0d5e-7a0b-4a53-9a43-0d6f3f1f9f10

{
  "stockId": "STK165047",
  "destination": { "countryCode": "LK", "portId": "LKHBA" },
  "contact": { "name": "Example Buyer", "email": "buyer@example.com", "replyBy": "email" }
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json
Cache-Control: no-store

{ "reference": "DEMO-Q-7KMPX2RD", "isSimulated": true }
```

## Errors

Every error is a problem document (RFC 9457). The site reads its `type`, never its text, and trusts a type only with the status it belongs to. So the page of a gateway, or a wrong address, is never read as "this vehicle is not listed".

```json
{
  "type": "/problems/invalid-fields",
  "title": "Some fields are not valid",
  "status": 422,
  "errors": [{ "pointer": "#/contact/email", "code": "invalid_format" }]
}
```

| What happened to a request                                                                              | Code in the site      | What the buyer reads                                               |
| ------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------ |
| 503 `unavailable`                                                                                       | `unavailable`         | The request was not sent. Try again                                |
| Any 429                                                                                                 | `rateLimited`         | Too many requests. Wait a little                                   |
| 409 `vehicle-not-available`                                                                             | `vehicleNotAvailable` | The vehicle is gone; a similar car or a general quote              |
| 422 `invalid-fields`                                                                                    | `invalidRequest`      | Links to the refused fields                                        |
| 400, 413, 415, or a key used for something else                                                         | `invalidRequest`      | Some details were not accepted                                     |
| No answer, a time limit, 409 `request-in-progress`, any other status, or an answer outside the contract | `unconfirmed`         | It may have arrived. Trying again unchanged does not send it twice |

After an attempt that may have arrived, a later 503 or 429 for the same request does not change the message to "not sent": the first attempt may still have reached the service. A 409 or 422 is final, because the service looks for a stored key first.

Reading is simpler: an unlisted vehicle is "not found", a refused search is an invalid query, and everything else offers "Try again" and keeps the search, the saved vehicles and the form.

## Sending a request twice

The site gives each request an `Idempotency-Key` and sends the same key and body again until it has an answer. A changed request gets a new key ([data-and-services.md](data-and-services.md#sending-a-request-again)).

The mock keeps the key with its first answer and a keyed hash of the request, in memory:

- the same key and request, also at the same moment, give one reference;
- an answer that was lost is given again;
- the same key with another request is refused with 422.

This shows the behaviour. **It is not durable.** A restart forgets every key, and two servers would not know each other's keys. A real service must store the key, the request and the answer in one transaction, in a store that all its servers share, and keep them for an agreed time (proposal: 24 hours or more).

## Limits of the mock

It is a test tool, not a backend.

- It listens on 127.0.0.1 only, and there is no option to change that. It refuses any `Host` but its own and sends no CORS header, so another site cannot read from it.
- It checks queries and bodies strictly, takes at most 32 KiB, 200 connections and 10,000 keys, and gives up on slow clients.
- It writes no request to a log or a file. Of a request it keeps a hash, until it stops.
- It serves photographs from a fixed list of names. No path is built from the address.
- It has no sign-in, rate limit, spam control, storage, email or monitoring.
- With `--allow-scenarios` a test can ask for a failure with the header `X-Mock-Scenario` (`tools/mock-api/scenarios.ts`). Without that option the header does nothing. The site never sends it, and a browser test checks that.

Do not host the mock, and do not open it to a network.

## How it is tested

| Question                                                               | Where                                                                        |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Do both data sources behave the same?                                  | The shared contract suites in `src/test`, run on the local and HTTP adapters |
| Does the client survive wrong, late, cut off and foreign answers?      | `tests/integration/httpClient.test.ts`, with a real local server             |
| Does the mock refuse what it should?                                   | `tests/integration/mockServer.test.ts`                                       |
| Do the answers of the mock and the bodies of the site fit the schemas? | `tests/contract/mockAnswers.test.ts`, with Ajv                               |
| Do the decoders, the form rules and the contract agree?                | `tests/contract/domain.test.ts`                                              |
| Is the document consistent?                                            | `tests/contract/document.test.ts`                                            |
| Do the journeys work in a browser?                                     | `tests/e2e` in both modes, `tests/e2e-http` for service failures             |

`document.test.ts` checks references, unused parts, operations, statuses, examples and every schema (JSON Schema 2020-12). It is **not a complete validation against the OpenAPI specification**: that needs a validator for OpenAPI, which is not installed. Run one before the contract is agreed.

## Connect a real service

1. **Agree the contract** with the team that owns the service: names, limits, codes, the time a key is kept. Change `openapi.yaml` first, then the decoders, and let `npm run test:api` show what no longer fits.
2. **Validate the document** with an OpenAPI validator.
3. **Test the service against the contract**, on a test system with invented data: the suites `describeInventorySourceContract` and `describeRequestService` run on any adapter.
4. **Route `/api/v1`** on the host of the site to the service. The site then needs no CORS and no change of `connect-src`. For another origin, both change, and `createHttpClient` takes another `basePath`.
5. **Pictures.** Add their host to `img-src` in the content policy if it is not the site itself. The contract has no field for the credit of a photograph; if pictures need one beside them, add it.
6. **Stock IDs.** The site knows two forms, `STK` and `CCD` with six digits (`src/domain/stockId.ts`). The contract allows more. Widen the rule if the real stock needs it.
7. **Say where requests go.** The service answers `requestMode: "testSystem"` until a person at CarChief really reads the requests, then `"live"`, and `isSimulated: false` in each confirmation. The words for `live` exist and need approval first.
8. **Build** with `npm run build:http`, run `npm run test:e2e:http`, then test on the test system.
9. **Complete the checklist** below.

## Before going live

Nothing in this list is done. Most of it is work on the server, and the browser cannot replace it.

- [ ] Contract agreed, versioned, and validated with an OpenAPI validator
- [ ] Every value checked again on the server
- [ ] Keys, requests and answers stored durably in one transaction, with an agreed time to keep them
- [ ] Rate limits and spam control on both request endpoints
- [ ] Decision on sign-in, and with it protection against forged requests (CSRF); the site sends no cookies today
- [ ] HTTPS, the headers of [security.md](security.md#response-headers) and `Cache-Control: no-store` on requests, set by the host
- [ ] Privacy text, consent, and the time that personal details are kept, approved for the `live` mode
- [ ] Logs without personal details; access to stored requests limited and recorded
- [ ] Monitoring and alerts for failed requests, and a person who reads the requests
- [ ] Demonstration labels, sample prices and invented stock removed; exchange rates from an agreed source
- [ ] French and Arabic reviewed by fluent speakers
- [ ] Tests with a screen reader and on real phones
- [ ] Load test, security test and a way back to the previous version
