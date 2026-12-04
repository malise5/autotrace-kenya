# AutoTrace Kenya

AutoTrace is a vehicle history platform for buyers in Kenya.
Enter a chassis number or VIN and AutoTrace checks connected sources in Japan, the UK and Kenya for mileage readings, accidents, ownership changes, service records and import events.
It then produces a report that leads with a plain-language risk verdict, links every finding to its evidence, and is honest about what the sources could not tell you.
The report is built to be read on a phone at a car yard as well as at a desk, and can be printed or saved as a PDF with a QR code that anyone can use to verify it.

## Status

**Phase 1: frontend on a demo API.**
The Next.js app in `frontend/` is complete and runs against a built-in demo API (`/api/demo/v1`) that serves fictional scenarios.
The real backend (Django, providers, payments, accounts) arrives in Phase 2 and later; see the design spec.

**All data is fictional.**
Every vehicle, record, document and provider in the demo is invented for demonstration.
Demo providers are labelled `DEMO` (for example `DEMO Auction Records Japan`), every demo screen shows a `DEMO DATA` banner, and no payment is ever taken.

## Prerequisites

- Node.js 22 and npm.
- Docker with Compose v2.24 or later, only if you want to run the container.

## Run locally

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev              # http://localhost:3000
```

## Run with Docker

From the repository root:

```bash
docker compose up -d --build frontend
```

The app is served at <http://localhost:3000>.
The image fails closed: it starts with the demo API off (`DEMO_MODE=false`).
The Compose service is the demo preview, so it sets `DEMO_MODE=true` and `API_INTERNAL_BASE_URL` itself.
Other optional settings are read from `frontend/.env` when it exists; the two values Compose sets take precedence over that file, so override them from your shell instead.
`NEXT_PUBLIC_*` values are inlined at build time.
Compose passes `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_SITE_URL` and `DEMO_MODE` from your shell environment as build arguments; rebuild after changing them.

A production build that is not a demo (`DEMO_MODE` is anything other than `true` at build time) fails unless `NEXT_PUBLIC_SITE_URL` is set to a public, non-localhost URL, because report QR codes and printed verification links bake it in.
For example:

```bash
docker build --build-arg DEMO_MODE=false --build-arg NEXT_PUBLIC_SITE_URL=https://autotrace.example -t autotrace-frontend ./frontend
```

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `DEMO_MODE` | `true` in `.env.example` and Compose; `false` in the image | Enables the demo API. Any value other than `true` makes every demo route return 404. At build time, `true` also allows a localhost `NEXT_PUBLIC_SITE_URL`. |
| `API_INTERNAL_BASE_URL` | `http://localhost:3000/api/demo/v1` in `.env.example` and Compose; unset in the image | Base URL the server uses for its own API calls (server-rendered pages such as `/verify`). Must reach the running server, including its port. |
| `NEXT_PUBLIC_API_BASE_URL` | `/api/demo/v1` | Base URL the browser uses for API calls. Build time. |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Public URL of the site. Report QR codes and printed verification links point at it, so it **must** be set to the real public URL for any shared deployment; a non-demo production build fails without one. Build time. |
| `DEMO_STEP_MS` | `1200` | Duration of each demo search step in milliseconds (a search has six steps). |
| `NEXT_PUBLIC_SEARCH_POLL_MS` | `1500` | How often the progress page polls a running search, in milliseconds. Build time. |
| `BIND_HOST` | `0.0.0.0` | Interface `npm run start:standalone` listens on (the Docker image always listens on `0.0.0.0`). |

## Tests

From `frontend/`:

```bash
npm run format:check           # Prettier (npm run format rewrites files)
npm run lint
npm run typecheck
npm test                       # Vitest unit and component tests
npx playwright install chromium   # once, to download the browser
npm run test:e2e               # Playwright: builds and starts the production server itself
```

The end-to-end suite runs every journey on a desktop (1440×900) and a phone (Pixel 7) profile.
It covers the demo scenarios below, accessibility (axe and a keyboard-only pass), layouts down to 320 px wide, printing and verification.

## Demo identifiers

| Identifier | Scenario | What you see |
|---|---|---|
| `NZE161-7012345` | Toyota Fielder, Japan → Kenya | High risk: mileage decrease, structural front accident, one UK provider unavailable. Report `ATK-7Q4M-2X9D`. |
| `ZRE142-1234567` | Toyota Axio, Japan → Kenya | Low risk: consistent mileage, full service records, auction sheet. Report `ATK-3LWD-8K2P`. |
| `ZZZDEM12345678901` | Mazda 2, UK-origin VIN | Medium risk: readings in miles, a minor accident, a 26-month service gap. Report `ATK-9VHN-4T6R`. |
| `GRX130-6000001` | Two Toyota Mark X vehicles match | You choose the vehicle; each choice has its own report (`ATK-5FZQ-1N8S`, `ATK-6HJR-3P7W`). |
| `KGC10-9999999` | Toyota Passo with a single record | Insufficient data; never offered for payment. Report `ATK-2BCX-7M5J`. |
| Any other valid chassis number or VIN | Not in connected sources | An honest no-match page with the search form prefilled. |
| Invalid input (for example `hello`) | Validation | An inline error naming the accepted formats. |

Reports with records open as a free preview; **Unlock full report** unlocks them for the demo without payment.
The sample report `ATK-SMPL-0001`, linked from the home page, is the high-risk report in full.
Any report can be checked at `/verify/<report ID>`.

## Documentation

- [Design spec](docs/superpowers/specs/2026-12-04-autotrace-design.md): product, architecture, design system and phases.
- [Phase 1 build plan](docs/superpowers/plans/2026-12-04-phase1-frontend-demo.md).
- [API contracts](docs/api-contracts.md): the v1 API the frontend consumes.
- [Frontend README](frontend/README.md): short command reference.
