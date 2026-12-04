# AutoTrace API contracts (v1)

The source of truth is `frontend/src/lib/api/schemas.ts` (Zod).
This document mirrors it for readers; if the two differ, the schemas win.
Phase 2 adds a contract test that validates Django responses against those schemas.

## Conventions

All bodies are JSON with `snake_case` keys.
Dates are `YYYY-MM-DD`.
Timestamps are ISO-8601 in UTC with a trailing `Z`.
Country codes are ISO 3166-1 alpha-2, uppercase.
Every response that contains demo data carries `"is_demo": true` at the top level.
Demo provider names start with `DEMO `.
The demo base path is `/api/demo/v1`.

Timestamps must be UTC with a trailing `Z`; offsets such as `+03:00` are rejected.

## Contract additions beyond the design spec

The following are not in spec section 7 and were added by the schemas.
`EvidenceUrl` is `{ url, expires_at }`.
`ContactRequest` and the `/contact` endpoint.
`retry_after_seconds` inside `error` on `429` responses.

## Endpoints

| Method | Path | Request schema | Response schema | Notes |
|---|---|---|---|---|
| `POST` | `/searches` | `CreateSearchRequestSchema` | `CreateSearchResponseSchema` (202) | Free; rate limited |
| `GET` | `/searches/{search_id}` | none | `SearchSchema` | Client polls every 1.5 s until a terminal status |
| `POST` | `/searches/{search_id}/confirm` | `ConfirmSearchRequestSchema` | `SearchSchema` | Only when status is `needs_confirmation` (else `409`); the response may carry a new `search_id` to poll |
| `GET` | `/reports/{report_id}` | none | `VehicleReportSchema` | `preview` or `full` |
| `POST` | `/reports/{report_id}/unlock` | none | `VehicleReportSchema` (`access: "full"`) | Demo only: no payment is taken |
| `GET` | `/verify/{report_id}` | none | `VerificationResultSchema` | Public verification |
| `GET` | `/evidence/{document_id}/url` | none | `EvidenceUrlSchema` | Short-lived signed URL (5 min) |
| `POST` | `/contact` | `ContactRequestSchema` | `{ "ok": true, "is_demo": true }` | Demo contact form |

## Create search

Request:

```json
{ "identifier": "nze161-7012345", "engine_number": "1NZ-1234567", "registration_number": "KDA 123A" }
```

`identifier` is required.
It is normalized (uppercase, whitespace removed, unicode dashes become `-`) and must match a VIN (`^[A-HJ-NPR-Z0-9]{17}$`) or a chassis number (`^[A-Z0-9]{2,8}-\d{4,8}$`).
`engine_number` (max 30) and `registration_number` (max 12) are optional and only disambiguate matches.

Response `202`:

```json
{ "search_id": "srch_8f2c", "status": "queued", "is_demo": true }
```

## Poll search

```json
{
  "search_id": "srch_8f2c",
  "status": "running",
  "identifier": "NZE161-7012345",
  "steps": [
    { "key": "validating", "label": "Validating vehicle identifier", "state": "done" },
    { "key": "country_records", "label": "Checking available country records", "state": "active" }
  ],
  "providers": [
    { "provider_id": "demo-jp-auction", "name": "DEMO Auction Records Japan", "country": "JP", "state": "completed", "records_found": 4 },
    { "provider_id": "demo-uk-mot", "name": "DEMO UK Roadworthiness Records", "country": "GB", "state": "unavailable", "message": "Provider did not respond within 30 s." }
  ],
  "candidates": [],
  "report_id": null,
  "is_demo": true
}
```

## Status enums

| Field | Values |
|---|---|
| `search.status` | `queued`, `running`, `needs_confirmation`, `completed`, `no_match`, `failed` |
| `step.key` | `validating`, `identifying`, `country_records`, `mileage`, `accidents`, `report` |
| `step.state` | `pending`, `active`, `done`, `skipped`, `failed` |
| `provider.state` | `pending`, `querying`, `completed`, `no_records`, `unavailable`, `timed_out`, `not_applicable` |
| `verification_status` | `verified`, `unverified`, `pending_review`, `disputed` |
| `risk.level` | `low`, `medium`, `high`, `insufficient_data` |
| `verify.status` | `valid`, `superseded`, `revoked` |
| `contact.topic` | `general`, `data_correction`, `partnership`, `dealer` |

Terminal search statuses are `needs_confirmation`, `completed`, `no_match` and `failed`.
`needs_confirmation` lists `candidates` of `{ vehicle_id, make, model, year, engine_number_masked }`.
Confirming returns a `Search`; the client continues polling the `search_id` in that response, which the stateless demo changes on confirmation.
A `vehicle_id` that is not one of the candidates is rejected with `400`.
`completed` sets `report_id`.

## Report access: preview and full

`VehicleReport` is a discriminated union on `access`.
In `preview`, `report_id`, `generated_at`, `is_demo`, `vehicle`, `summary`, `sources`, `access` and `price` are present.
In `preview`, `risk`, `countries`, `journey`, `mileage`, `accidents`, `ownership`, `service`, `import_export` and `limitations` are `null`.
The server omits hidden data; the client never receives data it merely blurs.
In `full`, all of those fields are required objects or arrays.
`price` is `{ "amount": 1500, "currency": "KES", "is_placeholder": true }` or `null`.
When the vehicle was not identified or risk would be `insufficient_data`, the report is `full` with `price: null`.

Preview example:

```json
{
  "report_id": "ATK-7Q4M-2X9D",
  "generated_at": "2026-12-04T08:00:00Z",
  "is_demo": true,
  "access": "preview",
  "price": { "amount": 1500, "currency": "KES", "is_placeholder": true },
  "vehicle": { "vehicle_id": "veh_1", "make": "Toyota", "model": "Fielder", "year": 2017, "chassis_number": "NZE161-7012345", "vin": null, "engine_number": null, "engine_capacity_cc": 1500, "fuel_type": "Petrol", "transmission": "CVT", "body_type": "Wagon", "colour": "Silver", "country_of_origin": "JP", "photo": null },
  "summary": { "mileage_observations": 2, "accidents": 1, "ownership_changes": 1, "service_records": 1, "countries_with_records": 2, "verified_events": 3 },
  "sources": [],
  "risk": null, "countries": null, "journey": null, "mileage": null, "accidents": null,
  "ownership": null, "service": null, "import_export": null, "limitations": null
}
```

`summary.ownership_changes` is `null` when the source does not share ownership data (`ownership.access` is `not_authorized`).
`null` means unknown and is shown as "Not available", never as zero.
The other summary counts are non-negative integers.

`risk.physical_checks` is an array of `{ code, text }`.
`code` is a stable snake_case identifier, unique within the report; `text` is the English wording.

```json
{ "code": "inspect_front_chassis_rails", "text": "Inspect the front chassis rails and radiator support for repair welds, kinks or replaced panels." }
```

The full shape of each section (`SourceRef`, `EvidenceDocument`, mileage readings and anomalies, accidents, ownership, service, import and export events) is defined in `schemas.ts`.

## Other responses

Verify:

```json
{ "report_id": "ATK-7Q4M-2X9D", "identifier_masked": "NZE•••-••••345", "make": "Toyota", "model": "Fielder", "year": 2017, "generated_at": "2026-12-04T08:00:00Z", "status": "valid", "is_demo": true }
```

Evidence URL:

```json
{ "url": "/demo-evidence/auction-sheet-fielder.svg", "expires_at": "2026-12-04T08:05:00Z" }
```

Contact request:

```json
{ "name": "Jane", "email": "jane@example.com", "phone": "0700000000", "topic": "general", "message": "At least twenty characters of message." }
```

`name` is 2 to 80 characters, `phone` is optional and at most 20, and `message` is 20 to 2000 characters after trimming.

## Errors

Every non-2xx response uses this body:

```json
{ "error": { "code": "invalid_identifier", "message": "Enter a 17-character VIN or a chassis number such as NZE161-7012345.", "fields": { "identifier": ["..."] } } }
```

`fields` is optional.
Codes used by the demo API: `invalid_identifier` and `validation_error` (`400`), `invalid_vehicle` (`400`, confirm), `not_found` (`404`, including every endpoint when `DEMO_MODE` is not `true`), `invalid_state` (`409`, confirm).
`429` responses use `code: "rate_limited"` and include `retry_after_seconds` inside `error`.
The typed client raises `ApiError` with `status`, `code`, `fields` and `retryAfterSeconds`.
A 2xx response that fails its schema raises `ApiError` with `code: "contract_violation"`.
A non-2xx response without a valid error body raises `ApiError` with `code: "http_error"`.

## Pagination

List endpoints are cursor-paginated as `{ "results": [], "next": "cursor|null" }`.
No Phase 1 endpoint is paginated.
