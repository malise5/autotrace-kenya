# AutoTrace Kenya — System Design

Status: draft for approval.
Date: 2026-12-04.
Scope of this document: the whole platform, with Phase 1 (frontend on demo data) specified in build-ready detail and later phases specified at architecture level.

## 1. Intent

AutoTrace lets a Kenyan buyer of an imported used car enter a chassis number or VIN and get one consolidated, source-backed history report before they pay.
The core promise is honesty: every finding points to its evidence, unavailable sources are shown as unavailable, and demo data is always labelled.

Two users must both be served well by the same report:

- **The yard buyer** — standing at a Mombasa or Nairobi yard, on a phone, possibly on a slow connection, deciding whether to pay a deposit in the next few minutes.
  They need a verdict first: risk level, the top findings in plain language, and what to physically check before paying.
- **The desk researcher** — comparing cars calmly on a laptop.
  They need the full evidence: every mileage reading, accident record, document and source, inspectable in detail.

The report is therefore verdict-first, evidence-below, on every screen size.

## 2. Goals, non-goals, anti-goals

### Goals

- A customer can enter an identifier, watch honest progress, and receive a report covering identity, risk, country history, mileage, accidents, ownership, service, import/export and data sources.
- Every record shows source organization, record date, retrieval date, verification status, evidence availability and source reference.
- Free search and preview; the full report is paid, and nobody is charged when no records are found.
- A professional, printable PDF report with a unique report ID and a QR code that resolves to a public verification page.
- A provider-agnostic integration layer so real data partners can be added without touching the report UI.

### Non-goals (for now)

- Market valuation, emissions, theft/police checks, finance/lien checks.
  These appear in the reference screenshots but are not in the brief; the data model leaves room for them as new record types.
- "Typical mileage for this model" comparison lines.
  These need real fleet statistics we do not have; showing them would be a fake statistic.
- A numeric 0–100 score.
  The brief specifies four classes: Low risk, Medium risk, High risk, Insufficient data.

### Anti-goals (would make this a failure even if it "works")

- Any screen that presents demo data, unverified data, or inferred data as verified fact.
- Claiming fraud (e.g. "fake mileage").
  We say "potential odometer inconsistency" and show the readings.
- Implying "no records" means "no events".
  Every empty state says that absence of records does not prove an event did not occur.
- Drawing a travel route between countries that is not supported by an evidenced export/import event.
- Exposing previous owners' personal data.
- Copying carVertical's (or any other company's) branding, colours, illustrations or copy.
  Their layouts informed this design; their identity does not.

## 3. Constraints and domain facts

- **Identifiers.**
  Most Kenyan used imports come from Japan, where vehicles carry a *chassis (frame) number* such as `NZE161-7012345`, not a 17-character VIN.
  UK, EU and US vehicles carry 17-character VINs.
  The search must accept both and must not reject a JDM frame number as an "invalid VIN".
- **Mileage units.** UK readings are often in miles; Japanese and Kenyan in km.
  We store the original value and unit, and a normalized km value.
- **Data protection.** Kenya Data Protection Act, 2019.
  Ownership history shows event dates, country and counts only.
  Personal data of previous owners is never shown without a lawful basis.
  The platform will need to register with the ODPC as a data controller/processor before launch (business task, noted here so it is not forgotten).
- **Connectivity.** The yard-buyer flow must work on a mid-range Android phone on 3G: small JS on the report route, skeletons instead of spinners, no blocking on chart libraries for the verdict.
- **Honesty about providers.** No real provider is connected in Phase 1.
  All provider names in demo data are fictional and prefixed so they cannot be mistaken for real organizations (e.g. "DEMO Auction Records Japan").

## 4. Approaches considered

How Phase 1 (frontend on demo data) is built:

- **A. Next.js + a stand-in API that speaks the real contract.** *(Chosen by the user.)*
  The API contract is written first and enforced at runtime with Zod.
  Small Next.js route handlers implement that contract over fictional fixtures, including the asynchronous search lifecycle and providers that report themselves unavailable.
  Switching to Django later is a base-URL configuration change.
- **B. Django skeleton from day one with mock providers.**
  Proves the contract end-to-end earlier, but puts backend work before dashboard approval, against the brief's ordering, and doubles the cost of every design iteration.
- **Rejected: fixtures imported straight into components.**
  Fastest to build but nothing holds the UI to the contract, breaking the brief's "keep the frontend connected to well-defined API contracts".

## 5. Phases

| Phase | Delivers | Gate |
|---|---|---|
| 0 | This document | User approval |
| 1 | Frontend on demo data: public site, search + progress, report dashboard, print/PDF layout, public verification page | User approves dashboard design |
| 2 | Django backend: models, migrations, search orchestration (Celery), mock providers behind the real provider interface, report API, risk engine, PDF rendering, auth, customer search history | Contract tests pass against the Phase 1 frontend |
| 3 | Admin dashboard: verification queue, document review, provider management, correction requests, user/report/payment management, analytics, failed-integration monitoring | User review |
| 4 | Payments (M-Pesa + card), real provider integrations as partnerships are signed | Per-provider review |

Each phase ships with tests.

## 6. System architecture

```mermaid
flowchart LR
  subgraph Client
    B[Browser / phone]
  end
  subgraph Web["Next.js (frontend)"]
    UI[App Router pages]
    DEMO["Demo API route handlers<br/>(Phase 1 only, DEMO_MODE=true)"]
  end
  subgraph API["Django + DRF (Phase 2+)"]
    REST[REST API /api/v1]
    ORCH[Search orchestrator]
    RISK[Risk engine]
    REP[Report builder]
  end
  subgraph Workers["Celery workers"]
    PJ[Provider jobs]
    PDF[PDF render job]
  end
  PG[(PostgreSQL)]
  RD[(Redis: broker, cache, rate limits)]
  S3[(S3-compatible storage: evidence, PDFs)]
  GOT[Gotenberg: HTML→PDF]
  PROV[[External providers / file imports / manual records]]

  B --> UI
  UI -->|Phase 1| DEMO
  UI -->|Phase 2+| REST
  REST --> ORCH --> PJ --> PROV
  PJ --> PG
  ORCH --> RISK --> REP --> PG
  REST --> RD
  PDF --> GOT
  GOT -->|renders /reports/:id/print| UI
  PDF --> S3
  REST -->|signed URLs| S3
```

Key decisions:

- **Modular monolith.** One Django project, bounded Django apps, one database.
- **Frontend talks to one base URL** (`NEXT_PUBLIC_API_BASE_URL`).
  In Phase 1 it points at `/api/demo/v1` on the Next.js server; in Phase 2 at Django's `/api/v1`.
  The demo route handlers return 404 unless `DEMO_MODE=true`, so they can never answer in production.
- **One report layout, two outputs.**
  The PDF is the Next.js `/reports/:id/print` page rendered by Gotenberg (headless Chromium in a container).
  The screen design and print design cannot drift apart.
  In Phase 1 the download button opens the print page and invokes the browser's print-to-PDF; Phase 2 replaces this with a server-rendered PDF stored in S3 and served via a signed URL.
- **Raw data is never thrown away.** Provider responses are stored as `DataSourceRecord` (raw payload + hash) before normalization; normalized records link back to it.

## 7. API contracts (v1)

Conventions:

- JSON, `snake_case` keys, ISO-8601 dates (`YYYY-MM-DD`) and timestamps (UTC, `Z`).
- Errors: `{ "error": { "code": "string", "message": "human readable", "fields": { "field": ["msg"] } } }`.
- List endpoints are cursor-paginated: `{ "results": [], "next": "cursor|null" }`.
- Every response that contains demo data carries `"is_demo": true` at the top level.
- Source of truth in Phase 1: `frontend/src/lib/api/schemas.ts` (Zod), mirrored by `docs/api-contracts.md`.
  Phase 2 adds a contract test that validates Django responses against these Zod schemas.

### 7.1 Create search

`POST /searches`

```json
{ "identifier": "NZE161-7012345", "engine_number": "1NZ-1234567", "registration_number": "KDA 123A" }
```

- `identifier` required; normalized server-side (uppercase, whitespace removed, unicode dashes → `-`).
  Accepted forms: 17-char VIN `^[A-HJ-NPR-Z0-9]{17}$`, or JDM chassis number `^[A-Z0-9]{2,8}-\d{4,8}$`.
- `engine_number`, `registration_number` optional, used only to disambiguate matches.

`202 Accepted`:

```json
{ "search_id": "srch_…", "status": "queued", "is_demo": true }
```

`400` with `code: "invalid_identifier"` and a message that names the accepted formats.
`429` with `code: "rate_limited"` and `retry_after_seconds`.

### 7.2 Poll search

`GET /searches/{search_id}` — the client polls every 1.5 s (TanStack Query `refetchInterval`), stopping on a terminal status.

```json
{
  "search_id": "srch_…",
  "status": "running",
  "identifier": "NZE161-7012345",
  "steps": [
    { "key": "validating", "label": "Validating vehicle identifier", "state": "done" },
    { "key": "identifying", "label": "Identifying vehicle", "state": "done" },
    { "key": "country_records", "label": "Checking available country records", "state": "active" },
    { "key": "mileage", "label": "Retrieving historical mileage", "state": "pending" },
    { "key": "accidents", "label": "Checking accident records", "state": "pending" },
    { "key": "report", "label": "Preparing vehicle report", "state": "pending" }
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

- `status`: `queued | running | needs_confirmation | completed | no_match | failed`.
- `step.state`: `pending | active | done | skipped | failed`.
- `provider.state`: `pending | querying | completed | no_records | unavailable | timed_out | not_applicable`.
- `needs_confirmation`: more than one vehicle matched; `candidates` lists `{ vehicle_id, make, model, year, engine_number_masked }` and the client calls `POST /searches/{id}/confirm { "vehicle_id": "…" }`.
- `completed`: `report_id` set; the client navigates to the report.
- `no_match`: vehicle could not be identified; the UI explains that the identifier may still be valid and records may not be held by connected sources.

### 7.3 Get report

`GET /reports/{report_id}` → `VehicleReport`:

```ts
type VerificationStatus = "verified" | "unverified" | "pending_review" | "disputed";

interface SourceRef {
  source_record_id: string;
  provider_id: string;
  organization: string;          // "DEMO Auction Records Japan"
  record_date: string;           // when the event happened / was recorded at source
  retrieved_at: string;          // when AutoTrace obtained it
  verification_status: VerificationStatus;
  evidence_count: number;        // documents/photos available
  source_reference: string;      // provider's own reference, e.g. auction sheet no.
}

interface VehicleReport {
  report_id: string;             // "ATK-7Q4M-2X9D" (human-readable, unique)
  generated_at: string;
  is_demo: boolean;
  vehicle: {
    vehicle_id: string;
    make: string; model: string; year: number | null;
    chassis_number: string; vin: string | null;
    engine_number: string | null;
    engine_capacity_cc: number | null;
    fuel_type: string | null; transmission: string | null;
    body_type: string | null; colour: string | null;
    country_of_origin: string | null;   // ISO 3166-1 alpha-2
    photo: { url: string; source: SourceRef } | null;
  };
  risk: {
    level: "low" | "medium" | "high" | "insufficient_data";
    headline: string;                    // one sentence
    reasons: { code: string; severity: "info" | "warning" | "critical"; text: string; section: SectionKey; source_record_ids: string[] }[];
    physical_checks: { code: string; text: string }[];  // { code: "inspect_front_chassis_rails", text: "Inspect front chassis rails for repair welds" }; codes are stable snake_case, unique per report
    methodology_version: string;
  };
  summary: {
    mileage_observations: number; accidents: number;
    ownership_changes: number | null;    // null when the source does not share ownership data (unknown, not zero)
    service_records: number; countries_with_records: number; verified_events: number;
  };
  countries: {
    country: string; records: number;
    earliest_event: string | null; latest_event: string | null;
    record_types: SectionKey[];
  }[];
  journey: {                              // only evidenced transitions
    from_country: string; to_country: string;
    event: "export" | "import"; date: string; source: SourceRef;
  }[];
  mileage: {
    readings: { id: string; date: string; value: number; unit: "km" | "mi"; value_km: number; country: string; context: string; source: SourceRef }[];
    anomalies: { id: string; type: "decrease" | "implausible_rate" | "unit_ambiguity"; reading_ids: string[]; explanation: string }[];
    confidence: "high" | "medium" | "low" | "none";
    confidence_reason: string;
  };
  accidents: {
    id: string; date: string; country: string;
    damage_category: string; severity: "minor" | "moderate" | "severe" | "unknown";
    zones: { zone: "front" | "rear" | "left" | "right" | "roof" | "undercarriage"; severity: "minor" | "moderate" | "severe" }[];
    structural_damage: boolean | null; airbag_deployed: boolean | null;
    evidence_kind: "recorded" | "physical_inspection";
    description: string;
    documents: EvidenceDocument[];
    source: SourceRef;
  }[];
  ownership: {
    access: "full" | "counts_only" | "not_authorized";
    change_count: number | null;
    events: { id: string; date: string; country: string; event: "first_registration" | "transfer" | "export_deregistration" | "import_registration"; source: SourceRef }[];
  };
  service: {
    records: { id: string; date: string; mileage_km: number | null; provider_name: string; country: string; category: string; parts_replaced: string[]; documents: EvidenceDocument[]; source: SourceRef }[];
    gaps: { from: string; to: string; months: number }[];
  };
  import_export: {
    id: string; date: string; country: string;
    event: "auction" | "export_certificate" | "shipment" | "arrival" | "pre_export_inspection" | "kenya_inspection" | "kenya_registration";
    description: string; documents: EvidenceDocument[]; source: SourceRef;
  }[];
  sources: { provider_id: string; organization: string; country: string; kind: "api" | "file_import" | "manual"; state: ProviderState; records_contributed: number; last_retrieved_at: string | null }[];
  limitations: string[];
}

interface EvidenceDocument {
  id: string; kind: "photo" | "auction_sheet" | "inspection_report" | "invoice" | "certificate" | "other";
  title: string; mime_type: string; thumbnail_url: string | null;
}

type SectionKey = "overview" | "risk" | "countries" | "mileage" | "accidents" | "ownership" | "service" | "import_export" | "sources";
```

### 7.3a Report access (free preview, pay to unlock — decided by the user)

Searching is free.
A completed search produces a report in `preview` access; paying unlocks `full` access to the same report.

- `VehicleReport` gains `access: "preview" | "full"` and `price: { amount: number; currency: "KES"; is_placeholder: boolean } | null`.
- In `preview`, the response contains `report_id`, `generated_at`, `is_demo`, `vehicle` (identity and specification; `photo` included), `summary` (counts), and `sources` (provider names and states).
  The fields `risk`, `countries`, `journey`, `mileage`, `accidents`, `ownership`, `service`, `import_export` and `limitations` are `null`.
  The server omits them; the client never receives hidden data it merely blurs.
- Preview is never charged for, and never offers payment, when the vehicle was not identified or the risk level would be `insufficient_data`.
  In that case the response is `access: "full"` with `price: null`, because there is nothing to sell, and the report says so plainly.
- Reports belong to the user who unlocked them; the `report_id` is unguessable.
  "Share" copies a read-only link that the owner can revoke (Phase 2).
- Phase 1: the preview shows locked section cards with their record counts and an "Unlock full report" panel.
  The unlock button calls the demo `POST /reports/{id}/unlock`, which returns the full report and shows "Demo unlock — no payment was taken."
- Phase 4 replaces the demo unlock with M-Pesa STK push or hosted card checkout. The report unlocks only after a verified payment webhook.

### 7.4 Other endpoints

| Method | Path | Purpose | Phase |
|---|---|---|---|
| `GET` | `/evidence/{document_id}/url` | Short-lived signed URL (5 min) for a document | 1 (demo: static file) |
| `GET` | `/verify/{report_id}` | Public verification: report ID, masked identifier, make/model/year, generated date, status `valid / superseded / revoked`, `is_demo` | 1 |
| `POST` | `/reports/{report_id}/unlock` | Demo: unlock without payment. Phase 4: start payment, unlock on webhook | 1 (demo) / 4 |
| `GET` | `/reports/{report_id}/pdf` | `302` to signed PDF URL, or `202` while rendering | 2 |
| `POST` | `/auth/register`, `/auth/login`, `/auth/logout`, `GET /auth/me` | Session auth (httpOnly cookie, CSRF) | 2 |
| `GET` | `/me/searches` | Customer search history (paginated) | 2 |
| `POST` | `/reports/{id}/corrections` | Customer data-correction request | 2 |
| — | `/admin-api/...` | Admin endpoints (verification queue, providers, documents…) | 3 |
| `POST` | `/payments/...` | M-Pesa STK push, card, webhooks | 4 |

## 8. Risk classification rules (methodology v1)

Deterministic and explainable; every reason links to the records that caused it.
Rules run on verified *and* unverified records, but a reason derived only from unverified records says so in its text and cannot by itself raise the level above Medium.

| Condition | Level contribution |
|---|---|
| Vehicle not identified, or fewer than 2 independent dated records | Insufficient data (overrides everything else) |
| Any mileage reading lower than an earlier reading by more than 1,000 km (after unit normalization) | High |
| Accident with structural damage or airbag deployment | High |
| Accident with severity severe, or 2+ moderate accidents | High |
| One moderate accident, or any minor accidents | Medium |
| Mileage confidence low (e.g. only one reading, or ambiguous units) | Medium |
| Service gap > 24 months where readings exist on both sides | Info only — never raises the level (missing records do not prove missing service) |
| None of the above | Low |

The final level is the highest contribution.
`physical_checks` are generated from the reasons (e.g. front structural damage → `{ "code": "inspect_front_chassis_rails", "text": "Inspect the front chassis rails and radiator support for repair welds or replaced panels." }`).
A Low result always shows the line: "Low risk means no concerning records were found in connected sources. It is not a guarantee of condition — have the vehicle physically inspected."

Phase 1 fixtures contain pre-computed `risk` and `mileage.anomalies`; Phase 2 implements these rules in Python and uses the same fixture scenarios as golden test cases.

## 9. Data model (Phase 2)

```mermaid
erDiagram
  Vehicle ||--o{ VehicleIdentifier : "has"
  Vehicle ||--o| VehicleSpecification : "has"
  Vehicle ||--o{ VehicleCountryHistory : "has"
  Vehicle ||--o{ MileageRecord : "has"
  Vehicle ||--o{ AccidentRecord : "has"
  AccidentRecord ||--o{ AccidentDamage : "has"
  Vehicle ||--o{ OwnershipRecord : "has"
  Vehicle ||--o{ ServiceRecord : "has"
  Vehicle ||--o{ InspectionRecord : "has"
  Vehicle ||--o{ ImportRecord : "has"
  Vehicle ||--o{ VehicleRiskAssessment : "assessed by"
  Vehicle ||--o{ VehicleReport : "reported in"
  DataProvider ||--o{ DataSourceRecord : "supplied"
  DataSourceRecord ||--o{ MileageRecord : "evidences"
  DataSourceRecord ||--o{ AccidentRecord : "evidences"
  DataSourceRecord ||--o{ OwnershipRecord : "evidences"
  DataSourceRecord ||--o{ ServiceRecord : "evidences"
  DataSourceRecord ||--o{ InspectionRecord : "evidences"
  DataSourceRecord ||--o{ ImportRecord : "evidences"
  DataSourceRecord ||--o{ VehicleCountryHistory : "evidences"
  DataSourceRecord ||--o{ EvidenceDocument : "attaches"
  VerificationRecord }o--|| DataSourceRecord : "reviews"
  User ||--o{ VerificationRecord : "performs"
  User ||--o{ VehicleReport : "purchases"
  User ||--o{ Payment : "makes"
  Payment |o--o| VehicleReport : "pays for"
  User ||--o{ AuditLog : "acts"
  VehicleReport ||--o| VehicleRiskAssessment : "snapshots"
```

Model notes:

- **Every historical record** (`MileageRecord`, `AccidentRecord`, `OwnershipRecord`, `ServiceRecord`, `InspectionRecord`, `ImportRecord`, `VehicleCountryHistory`) inherits an abstract `HistoricalRecord` with: `vehicle` FK, `source_record` FK (non-null), `record_date`, `country` (ISO alpha-2), `verification_status`, `superseded_by` (self FK, nullable), `created_at`.
  Corrections never update in place: a corrected record is a new row and the old row gets `superseded_by`.
  Reports read only rows where `superseded_by IS NULL`.
- **`DataSourceRecord`**: `provider` FK, `source_reference`, `raw_payload` (JSONB), `payload_sha256` (unique per provider → duplicate detection), `retrieved_at`, `ingestion_method` (`api | file_import | manual`), `normalizer_version`.
- **`VehicleIdentifier`**: `kind` (`vin | chassis | engine | registration`), `value_normalized`, `country`; unique on (`kind`, `value_normalized`); indexed for lookup.
- **`MileageRecord`**: `value`, `unit`, `value_km` (computed at write), indexed on (`vehicle`, `record_date`).
- **`AccidentDamage`**: `zone` enum, `severity`.
- **`OwnershipRecord`**: event type, date, country, `owner_count_after` — no personal fields in this table.
  If a partner supplies personal data it stays in `raw_payload`, encrypted at the field level and never serialized to customers.
- **`EvidenceDocument`**: S3 key (private bucket), `mime_type`, `sha256`, `kind`, `review_status`.
- **`VerificationRecord`**: append-only; `decision` (`verified | rejected | disputed`), `reviewer`, `notes`, `decided_at`.
- **`VehicleReport`**: public `report_id` (short, unguessable), `vehicle`, `user`, `snapshot` (JSONB of the exact report served — reports are immutable once generated), `risk_assessment` FK, `pdf_key`, `status` (`valid | superseded | revoked`).
- **`AuditLog`**: actor, action, object type/id, before/after diff, IP, timestamp; written for every admin mutation, every report view and every document URL issued.
- **`User`**: custom user model from day one (email login, role: `customer | reviewer | admin`).

## 10. External provider architecture (Phase 2)

```python
class ProviderAdapter(ABC):
    code: str                       # "demo-jp-auction"
    kind: Literal["api", "file_import", "manual"]
    supported_identifiers: set[IdentifierKind]
    timeout_seconds: int = 30
    max_retries: int = 2

    @abstractmethod
    def fetch(self, query: VehicleQuery) -> RawResult: ...            # network / file access only
    @abstractmethod
    def normalize(self, raw: RawResult) -> list[NormalizedRecord]: ...  # pure, unit-tested
```

- **Registry** of adapters configured per `DataProvider` row (enabled flag, credentials reference, rate limit).
  Credentials are read from environment/secret store by reference, never stored in the database.
- **Orchestration:** the search creates a Celery `chord` — one task per applicable provider, each with soft/hard time limits and exponential-backoff retries on transient errors — then a callback that matches, de-duplicates, scores risk and builds the report snapshot.
  Each task writes its state (`querying → completed | no_records | unavailable | timed_out`) to the search row so the poll endpoint reports real per-provider status.
- **Matching:** records attach to a vehicle only on an exact normalized identifier match; engine/registration numbers break ties; anything ambiguous goes to `needs_confirmation` or the admin review queue, never auto-merged.
- **Duplicate detection:** `payload_sha256` per provider at ingestion, plus a semantic key per record type (e.g. mileage: vehicle + date + value_km ± 1) at normalization.
- **File imports:** an admin uploads a partner file → stored in S3 → parsed by the adapter's `normalize` → records land as `pending_review`.
- **Manual records:** entered by a reviewer with an attached document; always `pending_review` until a second reviewer verifies.
- **Mock adapters** (`demo-*` codes) implement the same interface over the Phase 1 fixture scenarios, including deliberate timeouts and outages.
  They are only registered when `DEMO_MODE=True`, and every record they produce has `is_demo` set on its `DataProvider`.

## 11. Folder structures

### Repository

```
autotrace-kenya/
├── frontend/                 Next.js app (Phase 1)
├── backend/                  Django project (Phase 2)
├── docs/
│   ├── api-contracts.md
│   └── superpowers/specs/
├── docker-compose.yml        postgres, redis, minio, gotenberg, backend, worker, frontend
└── .env.example
```

### Frontend

```
frontend/src/
├── app/
│   ├── (marketing)/          layout with public header/footer
│   │   ├── page.tsx          Homepage
│   │   ├── how-it-works/  pricing/  about/  contact/  faq/
│   ├── (auth)/login/  (auth)/register/      forms only in Phase 1 (no backend yet)
│   ├── search/[searchId]/page.tsx           progress screen
│   ├── reports/[reportId]/page.tsx          report dashboard
│   ├── reports/[reportId]/print/page.tsx    print/PDF layout
│   ├── verify/[reportId]/page.tsx           QR verification page
│   └── api/demo/v1/…                        demo route handlers (DEMO_MODE only)
├── components/
│   ├── ui/                   shadcn/ui primitives
│   ├── layout/               SiteHeader, SiteFooter, DemoBanner
│   ├── search/               VehicleSearchForm, SearchProgress, ProviderStatusIndicator
│   └── report/               the report components listed in §13
├── lib/
│   ├── api/                  client.ts (fetch + Zod parse), schemas.ts, queries.ts (TanStack Query hooks)
│   ├── identifiers.ts        normalize + classify VIN / chassis / registration
│   ├── format.ts             dates, km/mi, country names and flags
│   └── demo/                 fixtures/*.json, scenarios.ts, search-lifecycle.ts
└── test/                     Vitest setup; e2e/ for Playwright
```

### Backend

```
backend/
├── config/                   settings/{base,dev,prod}.py, urls.py, celery.py
├── apps/
│   ├── core/                 base models, pagination, permissions, throttling
│   ├── accounts/             User, auth, roles
│   ├── vehicles/             Vehicle, VehicleIdentifier, VehicleSpecification
│   ├── history/              HistoricalRecord + all record types, AccidentDamage, EvidenceDocument
│   ├── providers/            DataProvider, DataSourceRecord, adapters/, registry, orchestration tasks
│   ├── searches/             Search lifecycle, matching
│   ├── verification/         VerificationRecord, review queue, corrections
│   ├── risk/                 rules engine (pure functions) + VehicleRiskAssessment
│   ├── reports/              VehicleReport, snapshot builder, PDF task
│   ├── payments/             Payment (Phase 4)
│   └── audit/                AuditLog, middleware/signals
└── tests/
```

## 12. Design system

Direction: an inspection document, not a marketing site — calm, precise, legible.
Navy carries the brand; colour elsewhere is reserved for meaning (verified, warning, serious), so a red or amber element always means something.

**Colour tokens** (CSS variables, mapped into Tailwind and shadcn themes):

| Token | Value | Use |
|---|---|---|
| `--navy-900` | `#0B1F3A` | Brand, header, primary buttons, headings |
| `--navy-700` | `#1E3A5F` | Hover, secondary emphasis |
| `--blue-600` | `#1D5FD1` | Links, focus rings, chart line, interactive accents |
| `--surface` | `#FFFFFF` | Cards |
| `--canvas` | `#F5F7FA` | Page background |
| `--border` | `#E3E8EF` | Card borders, dividers |
| `--ink-900 / 600 / 400` | `#0F172A / #475569 / #94A3B8` | Text hierarchy |
| `--verified` | `#15803D` on `#ECFDF3` | Verified records, Low risk |
| `--warning` | `#B45309` on `#FFF7E6` | Unverified, anomalies, Medium risk |
| `--critical` | `#B91C1C` on `#FEF2F2` | Serious findings, High risk |
| `--neutral-status` | `#475569` on `#F1F5F9` | Insufficient data, no records, unavailable |
| `--demo` | `#7C3AED` on `#F5F3FF` | DEMO DATA labels only — a hue used nowhere else, so it is never confused with a status |

All text/background pairs meet WCAG AA; status is never conveyed by colour alone (icon + label always).

**Typography:** IBM Plex Sans (UI and headings, weights 400/500/600) and IBM Plex Mono (VINs, chassis numbers, report IDs, source references), self-hosted via `next/font`.
Plex has an engineering, documentation feel that suits an inspection report.
Scale: 12 / 14 / 16 / 18 / 22 / 28 / 36 / 48; body 16 on mobile.
Numbers in tables and cards use tabular figures.

**Shape and depth:** card radius 12 px, control radius 8 px, 1 px borders with a single soft shadow level (`0 1px 2px rgb(15 23 42 / .06)`); no gradients except a very subtle navy hero background.

**Spacing:** 4 px base; cards pad 20 px mobile / 24 px desktop; sections separated by 32–48 px.

**Motion:** 150–200 ms transitions on hover/expand only; progress steps animate their check; respects `prefers-reduced-motion`.

**Status components** (one vocabulary everywhere): `VerificationBadge` (Verified / Unverified / Pending review / Disputed), `VehicleRiskBadge` (Low / Medium / High / Insufficient data), provider states (Completed / No records / Unavailable / Timed out / Not applicable).

## 13. Report experience

### Wireframes

Phone (yard buyer):

```
┌──────────────────────────────┐
│ ◆ AutoTrace           [menu] │
│ ▌DEMO DATA — fictional vehicle│
├──────────────────────────────┤
│ [photo]  Toyota Harrier 2017 │
│          NZE161-7012345  ⧉   │
│ ┌──────────────────────────┐ │
│ │ ▲ HIGH RISK              │ │
│ │ 2 serious findings       │ │
│ │ • Mileage lower in 2024  │ │
│ │   than in 2023  → view   │ │
│ │ • Front structural damage│ │
│ │   recorded 2022 → view   │ │
│ └──────────────────────────┘ │
│ Before you pay a deposit     │
│ ☐ Check odometer vs 92,000km │
│ ☐ Inspect front chassis rails│
│ [Download PDF] [Share]       │
├──────────────────────────────┤
│ Overview Countries Mileage ▸ │ ← sticky, scrollable tabs w/ status dots
├──────────────────────────────┤
│ 6 summary cards (2×3)        │
│ Japan ──export──▶ Kenya      │
│ Mileage chart …              │
└──────────────────────────────┘
```

Desktop (researcher):

```
┌────────────────────────────────────────────────────────────────────────┐
│ ◆ AutoTrace   How it works  Pricing  FAQ            [Check a vehicle] │
│ ▌DEMO DATA — this report uses fictional records for demonstration      │
├───────────────┬────────────────────────────────────────────────────────┤
│ SECTIONS      │ [photo] Toyota Harrier 2017      Report ATK-7Q4M-2X9D  │
│ ● Overview    │ Chassis NZE161-7012345 · 2.0L Petrol · CVT · Japan     │
│ ● Risk     ▲  │ ┌ Risk: HIGH ───────────────┐ ┌ Before you pay ─────┐ │
│ ● Countries   │ │ why + linked reasons      │ │ physical checks     │ │
│ ● Mileage  ▲  │ └───────────────────────────┘ └─────────────────────┘ │
│ ● Accidents ▲ │ [7 readings][1 accident][2 owner changes][3 svc][2 ctry][9 verified]
│ ● Ownership   │ Country history: Japan ──export 2023-03──▶ Kenya       │
│ ● Service     │ Mileage chart (full width, anomaly marker) + table     │
│ ● Import      │ Accidents: cards ◀▶ damage diagram                      │
│ ● Sources     │ …                                                       │
│ [Download PDF]│                                                         │
└───────────────┴────────────────────────────────────────────────────────┘
```

Behaviour:

- Left nav (desktop) / sticky tabs (mobile) carry a status dot per section: red/amber/green/grey, with a text label for screen readers.
- Every risk reason is a link to its section and highlights the referenced records.
- Every record row/card has a "Source" affordance that opens an **evidence drawer** (shadcn `Sheet`; bottom sheet on mobile, side panel on desktop) showing the full `SourceRef`, the documents (thumbnails → signed URL), and the verification status with an explanation of what that status means.
- Every section with no records renders `NoDataState`: "No historical records available from this source." plus "Missing records do not prove that an event never occurred."
  If a relevant provider was unavailable, the empty state says so and names it.
- Mileage chart: Recharts line of `value_km` over date; anomalous readings get an amber marker and the anomaly card sits directly above the chart with the exact wording: "Potential odometer inconsistency detected. A historical reading is higher than a later reading."
  Below the chart, a table of all readings (date, original value + unit, km, country, source, status).
  On mobile the chart is lazy-loaded below the verdict so the verdict renders without Recharts.
- Accident cards clearly label `Recorded accident evidence` vs `Physical inspection finding` with different icons.
- Ownership with `access: counts_only` shows counts and dates with a note explaining why names are not shown.
- Service gaps render as a dashed "No records found for 26 months" row in the timeline, worded as absence of records, not absence of service.

### Components (each with an exported props interface)

`VehicleSearchForm`, `VehicleOverviewCard`, `VehicleRiskBadge`, `VehicleSummaryCards`, `CountryHistoryTimeline` (per-country cards: flag, records, earliest/latest, record types), `VehicleJourneyMap` (horizontal route strip of countries joined only by evidenced export/import events; unrelated countries shown as unconnected chips), `MileageHistoryChart`, `MileageAnomalyCard`, `AccidentHistoryTimeline`, `AccidentDamageDiagram` (custom SVG top-down outline, five clickable zones plus an undercarriage inset), `OwnershipTimeline`, `ServiceHistoryTable`, `ImportHistoryTimeline`, `DataSourceCard`, `VerificationBadge`, `ReportDownloadButton`, `VehicleReportSkeleton`, `NoDataState`, `ProviderStatusIndicator`.
Additional: `RiskSummaryPanel` (verdict + reasons + physical checks), `EvidenceDrawer`, `ReportSectionNav`, `DemoBanner`, `SearchProgress`.

Vehicle photos in demo data are neutral SVG silhouettes labelled "Illustration", never photos of real vehicles.

## 14. Public website

Pages: Home, How It Works, Pricing, About, Contact, FAQ, Login, Register.

- **Home:** hero ("Before You Buy That Car, Know Its History." + supporting text from the brief) with `VehicleSearchForm` (identifier; engine and registration behind "Add more details (optional)" to keep the phone form short); then how it works (4 steps), what the report reveals (section tiles), sample report (live link to the demo high-risk report), benefits, pricing, FAQ, footer.
- **Pricing:** three plans in KES: Single report, 5-report pack, and Dealer (contact us).
  The prices are placeholders chosen by the designer, shown with a visible "Placeholder pricing" label, and kept in one config module so the real prices are a one-line change.
  Every plan states that searching and previews are free and that nobody is charged when no records are found.
- No fabricated statistics, testimonials, partner logos or "X reports run" counters anywhere.
- **Contact:** form validated with React Hook Form + Zod; Phase 1 submits to a demo endpoint and shows a clear "demo — message not sent" confirmation.
- **Login/Register:** fully built and validated forms; in Phase 1 submission shows "Accounts are not available in the demo yet." Search history arrives with real auth in Phase 2.

## 15. Phase 1 demo scenarios

All identifiers, providers and records are fictional.

| Identifier | Scenario | Exercises |
|---|---|---|
| `NZE161-7012345` | Toyota (Japan → Kenya), mileage decrease, front structural accident, one UK-style provider unavailable | High risk, anomaly, damage diagram, provider unavailable state |
| `ZRE142-1234567` | Japan → Kenya, consistent mileage, full service records, auction sheet | Low risk, evidence documents |
| `ZZZDEM12345678901` | UK-origin VIN, readings in miles, one minor accident, 26-month service gap | Medium risk, unit normalization, service gap |
| `GRX130-6000001` | Two vehicles match | `needs_confirmation` flow |
| `KGC10-9999999` | Identified, but only one record | Insufficient data |
| Any other valid identifier | Not found | `no_match` with honest explanation |
| Invalid input | Validation | Inline field error naming accepted formats |

Scenarios with records start in `preview` access; unlocking (demo, no payment) switches them to `full`.
The homepage "Sample report" link opens the high-risk scenario's full report directly.
The Insufficient data and no-match scenarios are never offered for payment.

The search lifecycle is stateless: the demo `search_id` encodes the scenario and start time, and each poll derives progress from elapsed time (≈6–8 s total), so it behaves identically in dev, tests and a deployed preview.

## 16. Security and performance (summary)

Phase 1 sets: strict CSP and security headers in `next.config`, input normalization and Zod validation on both form and route handler, no secrets in the client bundle.
Phase 2 adds: DRF throttling per IP and per user on search creation (Redis), session auth with httpOnly/SameSite cookies and CSRF, role-based permissions, private S3 bucket with 5-minute signed URLs, field-level encryption for any personal data, `AuditLog`, database indexes listed in §9, cached report snapshots (immutable, so cache safely by `report_id`), cursor pagination.
Payments in Phase 4 never touch card data directly (hosted checkout / M-Pesa STK push with signed webhook verification).

## 17. Testing (Phase 1)

- **Vitest + Testing Library:** identifier normalization/classification, Zod schemas against every fixture, formatting utilities, each report component's empty/loading/data states, risk/anomaly display logic.
- **Playwright E2E:** full journey per demo scenario on desktop (1440×900) and phone (390×844) viewports: home → search → progress → report → evidence drawer → print page → verify page; plus invalid input, no match, needs confirmation.
- **Accessibility:** `@axe-core/playwright` on home, progress, report and print pages with zero serious/critical violations; keyboard-only pass through the report.
- **Lint/types:** ESLint, `tsc --noEmit`, Prettier in CI.

## 18. Decisions made by the designer (open to correction)

- **Sample report in production.**
  Sample reports are real `VehicleReport` rows with `is_demo = true`, attached to demo `DataProvider` rows and seeded by a data migration from the Phase 1 fixtures.
  Django serves them like any other report, but they are publicly readable.
  The demo route handlers and mock adapters still never run in production.
- **Report reuse and supersession.**
  Snapshots are immutable.
  A new search for a vehicle always produces a new snapshot, except that the same user searching the same vehicle within 24 hours gets their existing report back.
  When a correction or newly ingested record changes a vehicle's data, its earlier reports are marked `superseded`.
  The verification page for a superseded report says "A newer report exists for this vehicle" and never changes the old report's contents.
- **Risk inputs.**
  "Independent records" means distinct `DataSourceRecord`s that have different `record_date`s.
  Mileage confidence is derived as follows:
  - `none` — no readings.
  - `low` — one reading, or any `unit_ambiguity` anomaly.
  - `medium` — two or three readings, or all readings come from a single provider.
  - `high` — four or more readings from at least two providers, with no unit ambiguity.
  `confidence_reason` states which of these rules applied.
- **Language.**
  The product launches in English only.
  The API returns stable `code`s next to English text for risk reasons, physical checks and errors, so Swahili can be added later without changing the contract.
  For example, a physical check is `{ "code": "inspect_front_chassis_rails", "text": "Inspect the front chassis rails and radiator support for repair welds, kinks or replaced panels." }`.
  UI strings are kept in one module per route.
- **Hosting.**
  Local development and Phase 1 previews run on Docker Compose.
  The production host and data-residency position are decided at the start of Phase 2, together with a review against the Kenya Data Protection Act's rules on cross-border transfers.

## 19. Left to the builder

- Exact copy for marketing pages (within the honesty rules above).
- Icon choices within Lucide.
- Exact SVG artwork for the damage diagram and vehicle silhouettes.
- Fixture content details beyond the scenario table.
