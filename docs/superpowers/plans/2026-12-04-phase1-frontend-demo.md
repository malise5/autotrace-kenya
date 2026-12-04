# AutoTrace Phase 1 — Frontend on Demo Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete AutoTrace customer journey (public site → search → honest progress → preview → demo unlock → full report dashboard → print/PDF → QR verification) in Next.js, served by a stand-in API that implements the v1 contract over fictional fixtures.

**Architecture:** Next.js App Router frontend in `frontend/`.
All data flows through a typed client (`apiFetch` + Zod) against `NEXT_PUBLIC_API_BASE_URL`; in Phase 1 that is `/api/demo/v1`, implemented by route handlers that return 404 unless `DEMO_MODE=true`.
The search lifecycle is stateless (state encoded in the search ID, progress derived from elapsed time); demo unlocks persist in a cookie.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, shadcn/ui, Lucide React, Recharts 3, React Hook Form 7 + @hookform/resolvers, Zod 4, TanStack Query 5, qrcode.react 4, country-flag-icons, Vitest 5 + Testing Library, Playwright 1.65 + @axe-core/playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-autotrace-design.md` — read §2, §7, §8, §12, §13, §14, §15 before starting any task.

## Global Constraints

- Work on branch `feat/phase1-frontend`. Commit steps apply only if the user has authorized commits for this run; otherwise stop at staging. No AI `Co-authored-by` trailers unless the user asks.
- Package manager: npm. Node 22. All commands run from `frontend/` unless stated.
- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`. No `any`.
- Next 16: route `params`/`searchParams` are Promises — `await` them.
- API JSON uses `snake_case`; TypeScript types are inferred from Zod (`z.infer`) and keep `snake_case` field names. No camelCase mapping layer.
- Every API response with demo data has `is_demo: true`; every screen showing such data renders `DemoBanner`.
- All demo provider names start with `DEMO ` (e.g. `DEMO Auction Records Japan`). No real organization names, logos or vehicle photos.
- Exact copy (verbatim from spec):
  - Hero headline: `Before You Buy That Car, Know Its History.`
  - Hero supporting text: `Discover a vehicle's hidden history. Check mileage records, accident history, ownership events, and import information using its chassis number.`
  - Primary CTA: `Check Vehicle History`
  - Tagline: `Know the real history before you buy.`
  - Empty state: `No historical records available from this source.` followed by `Missing records do not prove that an event never occurred.`
  - Mileage anomaly: `Potential odometer inconsistency detected. A historical reading is higher than a later reading.`
  - Low risk caveat: `Low risk means no concerning records were found in connected sources. It is not a guarantee of condition — have the vehicle physically inspected.`
  - Demo unlock: `Demo unlock — no payment was taken.`
- Never use the words "fraud", "fake" or "clocked" in UI copy.
- Status is never colour-only: every badge has an icon and a text label.
- Design tokens from spec §12 (colours, IBM Plex Sans/Mono, radii 12/8 px, single shadow level). Demo purple `#7C3AED` is used only for demo labelling.
- No fabricated statistics, testimonials, partner logos or counters.
- Identifier regexes (after normalization): VIN `^[A-HJ-NPR-Z0-9]{17}$`; chassis `^[A-Z0-9]{2,8}-\d{4,8}$`.

## Review Focus

1. **Messy pasted identifiers** — lowercase, inner spaces, a trailing newline, an en/em dash or a non-breaking hyphen in a chassis number should normalize and succeed; a VIN containing `I`, `O` or `Q` should get an error that says those letters never appear in VINs. Pinned in Task 2.
2. **Bad or stale URLs** — `/reports/NOPE`, a tampered `/search/srch_garbage`, and `/verify/NOPE` should show a designed not-found state, never a crash or a blank screen. Pinned in Tasks 4, 7, 8 and 12.
3. **Refreshing after unlock** — reloading the page or opening the print page after a demo unlock must still show the full report. Pinned in Tasks 4 and 9.
4. **A flaky connection during the search** — a failed poll should show "Connection lost — retrying…" and keep polling, not freeze on a spinner or bounce to an error page. Pinned in Task 7.
5. **A 320 px-wide phone with long values** — a long model name, a 17-character VIN and a long source reference must wrap or truncate with a copy button, with no horizontal page scroll. Pinned in Task 14.

---

## File map

```
frontend/
├── Dockerfile, .env.example, next.config.ts, vitest.config.ts, playwright.config.ts
src/
├── app/
│   ├── layout.tsx, globals.css, providers.tsx, not-found.tsx
│   ├── (marketing)/layout.tsx, page.tsx, how-it-works/, pricing/, about/, contact/, faq/
│   ├── (auth)/layout.tsx, login/page.tsx, register/page.tsx
│   ├── search/[searchId]/page.tsx
│   ├── reports/[reportId]/page.tsx, reports/[reportId]/print/page.tsx
│   ├── verify/[reportId]/page.tsx
│   └── api/demo/v1/
│       ├── searches/route.ts, searches/[searchId]/route.ts, searches/[searchId]/confirm/route.ts
│       ├── reports/[reportId]/route.ts, reports/[reportId]/unlock/route.ts
│       ├── evidence/[documentId]/url/route.ts, verify/[reportId]/route.ts, contact/route.ts
├── components/ui/                       shadcn primitives
├── components/layout/                   SiteHeader, SiteFooter, DemoBanner, Logo
├── components/status/                   VerificationBadge, VehicleRiskBadge, ProviderStatusIndicator, NoDataState, CountryFlag
├── components/search/                   VehicleSearchForm, SearchProgress, CandidatePicker
├── components/report/                   one file per component in spec §13
├── components/marketing/                section components for the homepage
├── lib/identifiers.ts, lib/format.ts, lib/pricing.ts, lib/site.ts
├── lib/api/schemas.ts, client.ts, queries.ts
├── lib/demo/fixtures/*.json, scenarios.ts, search-lifecycle.ts, guard.ts, unlock-cookie.ts, project.ts
public/demo-evidence/*.svg               illustrated documents, each stamped "DEMO DOCUMENT"
e2e/*.spec.ts
docs/api-contracts.md                    (repo root)
docker-compose.yml                       (repo root)
```

---

### Task 1: Scaffold, design tokens, tooling

**Files:**
- Create: `frontend/` via `npx create-next-app@16 frontend --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack`
- Create: `frontend/components.json` via `npx shadcn@4 init` (base colour slate, CSS variables)
- Modify: `frontend/src/app/globals.css`, `frontend/src/app/layout.tsx`, `frontend/next.config.ts`, `frontend/tsconfig.json`
- Create: `frontend/vitest.config.ts`, `frontend/src/test/setup.ts`, `frontend/playwright.config.ts`, `frontend/e2e/smoke.spec.ts`, `frontend/src/app/smoke.test.tsx`
- Create: `frontend/Dockerfile`, `frontend/.env.example`, `docker-compose.yml`, `frontend/src/lib/site.ts`

**Interfaces:**
- Produces: Tailwind theme tokens `navy-900, navy-700, blue-600, canvas, surface, border, ink-900, ink-600, ink-400, verified, verified-bg, warning, warning-bg, critical, critical-bg, neutral, neutral-bg, demo, demo-bg` (spec §12 values) usable as `bg-navy-900`, `text-verified`, etc.; fonts `font-sans` = IBM Plex Sans, `font-mono` = IBM Plex Mono.
- Produces: `site.ts` exports `SITE_NAME = "AutoTrace"`, `TAGLINE`, `siteUrl(): string` (reads `NEXT_PUBLIC_SITE_URL`, default `http://localhost:3000`).
- Produces: npm scripts `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:e2e` (`playwright test`).

- [ ] **Step 1:** Create branch `feat/phase1-frontend`; scaffold with the commands above; add shadcn components `button card badge sheet tabs tooltip dialog input label form select separator skeleton accordion table dropdown-menu sonner checkbox textarea`.
- [ ] **Step 2:** Install runtime deps `@tanstack/react-query zod react-hook-form @hookform/resolvers recharts lucide-react qrcode.react country-flag-icons` and dev deps `vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @playwright/test @axe-core/playwright`; run `npx playwright install chromium`.
- [ ] **Step 3:** Define tokens in `globals.css` (`@theme` block, Tailwind 4) and map shadcn variables (`--primary` = navy-900, `--ring` = blue-600, `--radius` = 0.75rem). Load IBM Plex Sans (400/500/600) and Plex Mono (400/500) with `next/font/google`; enable `font-variant-numeric: tabular-nums` on `.tabular`.
- [ ] **Step 4:** In `next.config.ts` add headers for all routes: `Content-Security-Policy` (`default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'` plus `'unsafe-eval'` only when `NODE_ENV=development`; `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Set `output: "standalone"`.
- [ ] **Step 5:** `.env.example`: `DEMO_MODE=true`, `NEXT_PUBLIC_API_BASE_URL=/api/demo/v1`, `API_INTERNAL_BASE_URL=http://localhost:3000/api/demo/v1`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, `DEMO_STEP_MS=1200`. Dockerfile: multi-stage node:22-alpine build → standalone runner, non-root user. Root `docker-compose.yml`: one `frontend` service on port 3000 with `env_file: frontend/.env`.
- [ ] **Step 6:** Write `smoke.test.tsx` (renders a component using `bg-navy-900` and asserts it is in the document) and `e2e/smoke.spec.ts` (GET `/` → status 200, response has `content-security-policy` header). Configure Playwright projects `desktop` (1440×900) and `mobile` (Pixel 7, 412×915), `webServer: npm run build && npm run start` with `DEMO_STEP_MS=150`.
- [ ] **Step 7:** Run `npm run lint && npm run typecheck && npm test && npm run test:e2e` — all pass. Run `docker compose build frontend` — succeeds.
- [ ] **Step 8:** Commit `chore(frontend): scaffold Next.js app with design tokens and test tooling`.

### Task 2: Identifier normalization and formatting utilities

**Files:**
- Create: `frontend/src/lib/identifiers.ts`, `frontend/src/lib/identifiers.test.ts`, `frontend/src/lib/format.ts`, `frontend/src/lib/format.test.ts`

**Interfaces:**
- Produces:
  - `normalizeIdentifier(raw: string): string` — NFKC, trim, uppercase, remove all whitespace, map `‐ ‑ ‒ – — − ー` to `-`.
  - `classifyIdentifier(normalized: string): "vin" | "chassis" | null`
  - `identifierError(raw: string): string | null` — null when valid; otherwise a user-facing message.
  - `maskIdentifier(id: string): string` — keep first 3 and last 3 characters, replace other alphanumerics with `•`, keep `-`.
  - `formatDate(iso: string): string` → `"14 Mar 2023"`; `formatDateTime(iso)` → `"14 Mar 2023, 10:42 EAT"` (Africa/Nairobi).
  - `formatKm(n: number): string` → `"92,000 km"`; `formatMileage(value: number, unit: "km" | "mi"): string` → `"38,214 mi"`.
  - `countryName(code: string): string` via `Intl.DisplayNames` (`"JP"` → `"Japan"`).

- [ ] **Step 1: Write failing tests** with these cases:

```ts
expect(normalizeIdentifier(" nze161–7012345\n")).toBe("NZE161-7012345");
expect(normalizeIdentifier("zzz dem 12345678901")).toBe("ZZZDEM12345678901");
expect(classifyIdentifier("ZZZDEM12345678901")).toBe("vin");
expect(classifyIdentifier("NZE161-7012345")).toBe("chassis");
expect(classifyIdentifier("ABC")).toBeNull();
expect(identifierError("1HGCM82633A00435O")).toMatch(/letters I, O and Q/);
expect(identifierError("")).toBe("Enter a chassis number or VIN.");
expect(identifierError("hello")).toMatch(/17-character VIN.*chassis number such as NZE161-7012345/);
expect(identifierError("nze161-7012345")).toBeNull();
expect(maskIdentifier("NZE161-7012345")).toBe("NZE•••-••••345");
expect(formatKm(92000)).toBe("92,000 km");
expect(formatMileage(38214, "mi")).toBe("38,214 mi");
expect(formatDate("2023-03-14")).toBe("14 Mar 2023");
expect(countryName("JP")).toBe("Japan");
```

- [ ] **Step 2:** Run `npx vitest run src/lib` — FAIL (modules missing).
- [ ] **Step 3:** Implement. `identifierError` rule order: empty → 17 chars that fail VIN regex only because of `I/O/Q` → generic format message `"Enter a 17-character VIN or a chassis number such as NZE161-7012345."`.
- [ ] **Step 4:** Run `npx vitest run src/lib` — PASS.
- [ ] **Step 5:** Commit `feat(frontend): identifier normalization and formatting utilities`.

### Task 3: API contract — Zod schemas, client, contract doc

**Files:**
- Create: `frontend/src/lib/api/schemas.ts`, `frontend/src/lib/api/schemas.test.ts`, `frontend/src/lib/api/client.ts`, `frontend/src/lib/api/client.test.ts`, `docs/api-contracts.md`

**Interfaces:**
- Produces (Zod schemas, with `type X = z.infer<typeof XSchema>` for each): `VerificationStatusSchema`, `SourceRefSchema`, `EvidenceDocumentSchema`, `SectionKeySchema`, `ProviderStateSchema`, `CreateSearchRequestSchema`, `CreateSearchResponseSchema`, `SearchStatusSchema`, `SearchSchema` (spec §7.2, including `steps`, `providers`, `candidates`, `report_id`), `ConfirmSearchRequestSchema`, `VehicleReportSchema` (spec §7.3 plus §7.3a `access` and `price`), `VerificationResultSchema` (spec §7.4 verify), `EvidenceUrlSchema` (`{ url: string, expires_at: string }`), `ApiErrorBodySchema`.
- `VehicleReportSchema` is a discriminated union on `access`: in `"preview"` the fields `risk, countries, journey, mileage, accidents, ownership, service, import_export, limitations` are `z.null()`; in `"full"` they are required objects. Export `type FullReport = Extract<VehicleReport, { access: "full" }>`.
- `CreateSearchRequestSchema.identifier` uses `.transform(normalizeIdentifier)` and a `superRefine` using `identifierError`; `engine_number` optional `string().max(30)`; `registration_number` optional `string().max(12)`.
- `client.ts`: `class ApiError extends Error { status: number; code: string; fields?: Record<string, string[]> }`; `apiBaseUrl(): string` (server side uses `API_INTERNAL_BASE_URL`, browser uses `NEXT_PUBLIC_API_BASE_URL`); `apiFetch<S extends z.ZodType>(path: string, schema: S, init?: RequestInit): Promise<z.infer<S>>` — throws `ApiError` on non-2xx (parsing the error body) and on schema mismatch (`code: "contract_violation"`).

- [ ] **Step 1: Write failing tests:** a full sample report and a preview sample (inline objects in the test) parse; a preview with non-null `mileage` fails; a report with `verification_status: "maybe"` fails; `CreateSearchRequestSchema.parse({ identifier: " nze161-7012345 " }).identifier === "NZE161-7012345"`; `apiFetch` with mocked `fetch` returning 400 `{ error: { code: "invalid_identifier", message: "m" } }` rejects with `ApiError` `{ status: 400, code: "invalid_identifier" }`; a 200 that fails the schema rejects with `code: "contract_violation"`.
- [ ] **Step 2:** Run `npx vitest run src/lib/api` — FAIL.
- [ ] **Step 3:** Implement schemas exactly per spec §7.2–§7.4 and §7.3a; implement the client.
- [ ] **Step 4:** Run — PASS.
- [ ] **Step 5:** Write `docs/api-contracts.md`: endpoints table, request/response examples, status enums, error format, preview vs full rules, and a line stating `frontend/src/lib/api/schemas.ts` is the source of truth. One sentence per line.
- [ ] **Step 6:** Commit `feat(frontend): v1 API contract schemas and typed client`.

### Task 4: Demo fixtures, scenarios and route handlers

**Files:**
- Create: `frontend/src/lib/demo/fixtures/{high-risk,low-risk,medium-risk,insufficient,confirm-a,confirm-b}.json`
- Create: `frontend/src/lib/demo/scenarios.ts`, `search-lifecycle.ts`, `guard.ts`, `unlock-cookie.ts`, `project.ts`, and `*.test.ts` for each
- Create: all route handlers under `frontend/src/app/api/demo/v1/` (file map), `frontend/src/app/api/demo/v1/handlers.test.ts`
- Create: `frontend/public/demo-evidence/{auction-sheet,inspection-report,service-invoice,export-certificate,damage-photo-front}.svg`

**Interfaces:**
- Consumes: schemas and `normalizeIdentifier`, `classifyIdentifier`, `maskIdentifier` (Tasks 2–3).
- Produces:
  - `SCENARIOS: Record<ScenarioKey, Scenario>` where `ScenarioKey = "high" | "low" | "medium" | "confirm" | "insufficient"`; `scenarioForIdentifier(normalized: string): ScenarioKey | "no_match"`.
  - `REPORT_FIXTURES: Record<string, FullReport>` keyed by report ID; `SAMPLE_REPORT_ID = "ATK-SMPL-0001"` aliases the high-risk fixture and is always served `full`.
  - `encodeSearchId(state: { s: ScenarioKey | "no_match"; t: number; id: string; v?: string }): string` → `"srch_" + base64url(JSON)`; `decodeSearchId(id: string): SearchState | null` (Zod-validated; null on any failure).
  - `deriveSearch(state: SearchState, now: number, stepMs: number): Search` — pure.
  - `toPreview(report: FullReport, price: Price): VehicleReport` — nulls the gated fields.
  - `readUnlocked(cookieHeader: string | null): Set<string>`; `withUnlocked(set: Set<string>, reportId: string): string` (Set-Cookie value; cookie `atk_demo_unlocked`, `HttpOnly; SameSite=Lax; Path=/; Max-Age=86400`).
  - `demoGuard(): Response | null` — returns a 404 JSON error response unless `process.env.DEMO_MODE === "true"`.
- Report IDs and identifiers (spec §15):

| Scenario | Identifier | Report ID | Risk |
|---|---|---|---|
| high | `NZE161-7012345` | `ATK-7Q4M-2X9D` | high |
| low | `ZRE142-1234567` | `ATK-3LWD-8K2P` | low |
| medium | `ZZZDEM12345678901` | `ATK-9VHN-4T6R` | medium |
| confirm → `veh_grx130_a` | `GRX130-6000001` | `ATK-5FZQ-1N8S` | low |
| confirm → `veh_grx130_b` | `GRX130-6000001` | `ATK-6HJR-3P7W` | insufficient_data |
| insufficient | `KGC10-9999999` | `ATK-2BCX-7M5J` | insufficient_data |

- Fixture values that are pinned:
  - **High-risk (Toyota Fielder 2017).** Japan → Kenya.
    - Mileage readings: 2019-06-12 21,400 km; 2021-05-20 45,000 km; 2022-04-18 68,000 km; 2023-01-30 92,000 km (JP auction); 2024-02-09 54,000 km (KE inspection).
    - One `decrease` anomaly references the 2023 and 2024 reading IDs.
    - Accident 2022-09-03, JP, severe, zones `front: severe` and `left: moderate`, `structural_damage: true`, `airbag_deployed: false`, `evidence_kind: "recorded"`, with `auction-sheet` and `damage-photo-front` documents.
    - Journey: export JP→KE 2023-03-14; import KE 2023-04-27.
    - Ownership `access: "counts_only"`, `change_count: 2`.
    - Sources include `DEMO UK Roadworthiness Records` with state `unavailable`.
    - At least one record is `unverified`.
    - Risk reasons: two `critical` (mileage decrease, structural damage), each with `source_record_ids` and `section`.
    - `physical_checks` (at least 3).
  - **Low-risk (Toyota Axio 2018).**
    - Four increasing readings from two providers, so mileage confidence is `high`.
    - Five service records, an export certificate, a pre-export inspection and a Kenyan inspection; no accidents.
  - **Medium-risk (UK VIN, 2016).**
    - Readings in `mi`: 2017-03-01 9,800; 2018-03-05 18,900; 2019-03-02 27,450; 2021-05-11 38,214.
    - One minor rear accident (`evidence_kind: "physical_inspection"`).
    - Service gap 2019-03 to 2021-05 (26 months).
  - **Insufficient data.** Exactly one dated record; `price: null`, `access: "full"`; `risk.level` is `insufficient_data`.
- Create `frontend/src/lib/pricing.ts` exporting `PRICING_PLANS` and `PREVIEW_PRICE = { amount: 1500, currency: "KES", is_placeholder: true }` (plan shapes in Task 13); previews carry `PREVIEW_PRICE`.
- Lifecycle timing: six steps, step `i` is `done` after `(i+1)*stepMs`. Providers move from `querying` to their final state between steps 3 and 5. Status is `completed` (or `no_match`/`needs_confirmation`) at `6*stepMs`. `stepMs` comes from `DEMO_STEP_MS`, default 1200. `needs_confirmation` appears after step 2 and pauses there until confirmed.

- [ ] **Step 1: Write failing tests:**
  - every JSON fixture passes `VehicleReportSchema`, every fixture has `is_demo: true`, and every `organization` starts with `"DEMO "`;
  - every `source_record_ids` entry in risk reasons exists in some record's `source.source_record_id`;
  - `decodeSearchId(encodeSearchId(s))` round-trips; `decodeSearchId("srch_garbage")` is null;
  - `deriveSearch` at `t+0` has the first step `active`, and at `t+6*stepMs` has `completed` with `report_id`;
  - `toPreview(high).mileage === null` and `toPreview(high).summary.mileage_observations === 5`;
  - `readUnlocked(withUnlocked(new Set(), "ATK-7Q4M-2X9D")…)` contains the ID.
- [ ] **Step 2: Write failing handler tests** (call exported `GET`/`POST` with `new Request(...)`):
  - `POST /searches {identifier:"hello"}` → 400 with `code: "invalid_identifier"`;
  - `POST` with a valid identifier → 202 with a `search_id`;
  - `GET /searches/srch_garbage` → 404;
  - `GET /reports/ATK-7Q4M-2X9D` without the cookie → `access: "preview"`;
  - `POST .../unlock` → full report plus a `Set-Cookie` header; a following `GET` with that cookie → `access: "full"`;
  - `GET /reports/ATK-SMPL-0001` → `access: "full"`;
  - `GET /reports/NOPE` → 404;
  - `GET /verify/ATK-7Q4M-2X9D` → `identifier_masked: "NZE•••-••••345"`, `status: "valid"`;
  - with `DEMO_MODE` unset, every handler → 404.
- [ ] **Step 3:** Run `npx vitest run src/lib/demo src/app/api` — FAIL.
- [ ] **Step 4:** Implement fixtures, helpers and handlers. Each handler calls `demoGuard()` first, then validates input with the Task 3 schemas. The evidence URL handler returns `/demo-evidence/<file>.svg` with `expires_at` = now + 5 min. The contact handler accepts the contact form and returns `{ demo: true }`.
- [ ] **Step 5:** Run — PASS.
- [ ] **Step 6:** Commit `feat(frontend): demo API with fictional scenarios and stateless search lifecycle`.

### Task 5: Query hooks, providers, layout shell, status primitives

**Files:**
- Create: `frontend/src/lib/api/queries.ts`, `frontend/src/app/providers.tsx`
- Create: `frontend/src/components/layout/{Logo,SiteHeader,SiteFooter,DemoBanner}.tsx`
- Create: `frontend/src/components/status/{VerificationBadge,VehicleRiskBadge,ProviderStatusIndicator,NoDataState,CountryFlag}.tsx` + `status.test.tsx`
- Create: `frontend/src/app/not-found.tsx`
- Modify: `frontend/src/app/layout.tsx`

**Interfaces:**
- Produces hooks:
  - `useCreateSearch()` — mutation returning `CreateSearchResponse`.
  - `useSearch(searchId: string, opts?: { pollMs?: number })` — polls every 1500 ms until the status is terminal (`completed | needs_confirmation | no_match | failed`). Exposes `isPollError: boolean` when the latest poll failed but earlier data exists, and keeps polling with `retry: 3` per attempt.
  - `useConfirmSearch(searchId)`.
  - `useReport(reportId)`, with query key `["report", reportId]`.
  - `useUnlockReport(reportId)` — on success it calls `setQueryData(["report", id], full)`.
  - `useEvidenceUrl()` — a mutation taking `documentId`.
  - `useVerification(reportId)`.
- Produces components:
  - `VerificationBadge({ status: VerificationStatus; size?: "sm" | "md" })`. Labels: Verified, Unverified, Pending review, Disputed.
  - `VehicleRiskBadge({ level; size?: "sm" | "lg" })`. Labels: Low risk, Medium risk, High risk, Insufficient data.
  - `ProviderStatusIndicator({ provider: Search["providers"][number] | VehicleReport["sources"][number] })`. Labels: Querying, Completed, No records, Unavailable, Timed out, Not applicable. It shows `records_found` and `message` when present.
  - `NoDataState({ title?: string; unavailableProviders?: string[] })`. It always renders both exact empty-state sentences. When the list is non-empty it adds: `Not checked: {names} did not respond.`
  - `CountryFlag({ code: string; className?: string })` uses `country-flag-icons/react/3x2` and has an `aria-label` of the country name.
  - `DemoBanner()` renders: `DEMO DATA — this report uses fictional vehicles, providers and records for demonstration.`
- `SiteHeader` links: How it works, Pricing, FAQ, About, Contact; CTA "Check a vehicle" → `/#search`; on mobile it uses a `Sheet` menu. `SiteFooter` has the tagline, links, a data-protection note and a disclaimer.

- [ ] **Step 1: Write failing tests:**
  - each badge renders its label text plus an `svg` icon;
  - `NoDataState` renders both exact sentences and the "Not checked" line;
  - `VehicleRiskBadge level="insufficient_data"` shows `Insufficient data`;
  - `useSearch` stops polling after `completed` (use a fake `fetch` sequence: running, completed, then assert no third call after 5 s of fake timers).
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. Wrap the app in `QueryClientProvider` and the `sonner` Toaster. **Step 4:** Run — PASS.
- [ ] **Step 5:** Commit `feat(frontend): query hooks, layout shell and status components`.

### Task 6: Vehicle search form

**Files:**
- Create: `frontend/src/components/search/VehicleSearchForm.tsx`, `VehicleSearchForm.test.tsx`

**Interfaces:**
- Consumes: `CreateSearchRequestSchema`, `useCreateSearch`.
- Produces: `VehicleSearchForm({ variant?: "hero" | "compact"; defaultIdentifier?: string })`. On success it calls `router.push("/search/" + search_id)`. It maps an `ApiError` with `fields` onto field errors, and a `rate_limited` error onto a form-level message that includes `retry_after_seconds`.

Layout: the identifier input is labelled "Chassis number or VIN", in mono font, with `autoCapitalize="characters"`, `autoComplete="off"` and `spellCheck=false`. Help text: `Find it on the logbook, the auction sheet, or stamped on the chassis.` An "Add more details (optional)" disclosure reveals the engine number and registration number fields. The submit button reads `Check Vehicle History` and shows a spinner and `aria-busy` while pending.

- [ ] **Step 1: Write failing tests:**
  - submitting empty shows `Enter a chassis number or VIN.` and does not call fetch;
  - typing `nze161–7012345` and submitting calls fetch with body identifier `NZE161-7012345` and then pushes `/search/srch_…`;
  - the optional fields are hidden until the disclosure is opened;
  - a server 400 with `fields.identifier` shows that message under the input.
- [ ] **Step 2:** FAIL → **Step 3:** implement with React Hook Form + `zodResolver(CreateSearchRequestSchema)` → **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(frontend): vehicle search form`.

### Task 7: Search progress page

**Files:**
- Create: `frontend/src/app/search/[searchId]/page.tsx`, `frontend/src/components/search/{SearchProgress,CandidatePicker}.tsx`, `SearchProgress.test.tsx`

**Interfaces:**
- Consumes: `useSearch`, `useConfirmSearch`, `ProviderStatusIndicator`, `VehicleSearchForm`.
- Produces: `SearchProgress({ search: Search; isPollError: boolean })`; `CandidatePicker({ candidates; onConfirm(vehicleId: string): void; pending: boolean })`.

Behaviour by status:
- **running / queued:** a checklist of the six steps (done ✓, active animated, pending muted) and a provider list below it. The heading reads `Checking {identifier}` in mono font. The step list is an `aria-live="polite"` region.
- **completed:** `router.replace("/reports/" + report_id)`.
- **needs_confirmation:** `CandidatePicker` cards showing make/model/year and the masked engine number.
- **no_match:** the heading `We couldn't identify this vehicle in connected sources`. Body copy explains that the identifier may still be valid and that the records may not be held by connected sources. It lists the providers checked with their states and shows a compact `VehicleSearchForm` prefilled with the identifier.
- **failed:** an error card with a Retry button that starts a new search.
- **404 / undecodable ID:** a not-found card linking to a new search.
- **`isPollError`:** an inline amber notice `Connection lost — retrying…` above the steps; progress stays visible.

- [ ] **Step 1: Write failing tests:**
  - renders six step labels exactly as in spec §7.2;
  - an `unavailable` provider shows `Unavailable` and its message;
  - `needs_confirmation` renders two candidates, and clicking one calls `onConfirm("veh_grx130_a")`;
  - `isPollError` shows `Connection lost — retrying…` while the steps remain rendered.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(frontend): search progress, confirmation and no-match states`.

### Task 8: Report shell — overview, risk, summary, navigation, evidence drawer

**Files:**
- Create: `frontend/src/app/reports/[reportId]/page.tsx`
- Create: `frontend/src/components/report/{ReportView,VehicleOverviewCard,RiskSummaryPanel,VehicleSummaryCards,ReportSectionNav,ReportSection,EvidenceDrawer,SourceButton,VehicleReportSkeleton,VehicleSilhouette}.tsx` + `report-shell.test.tsx`
- Create: `frontend/src/components/report/section-status.ts` + test

**Interfaces:**
- Consumes: `useReport`, the status components, `FullReport`/`VehicleReport` types.
- Produces:
  - `sectionStatus(report: FullReport, key: SectionKey): "critical" | "warning" | "ok" | "empty"`. The status is the highest risk-reason severity for that section, otherwise `ok` if the section has records, otherwise `empty`.
  - `ReportView({ report: VehicleReport })` is the single place that decides preview versus full layout.
  - `ReportSection({ id: SectionKey; title: string; description: string; status; children })` renders `<section id aria-labelledby>`.
  - `EvidenceDrawer` is controlled through a context: `useEvidence(): { open(source: SourceRef, documents?: EvidenceDocument[]): void }`.
  - `SourceButton({ source; documents? })` is a small "Source" button that opens the drawer.
  - `VehicleOverviewCard({ vehicle; reportId; generatedAt; isDemo })` shows the identifier with a copy button.
  - `RiskSummaryPanel({ risk })` shows the badge, the headline, each reason linked to `#section` (focusing the section), and the "Before you pay a deposit" checklist of `physical_checks` (with checkboxes that are local state only). A `low` result shows the Low risk caveat.
  - `VehicleSummaryCards({ summary })` shows six cards with icons; the labels map one-to-one to the summary fields.

Layout:
- Below `lg`: a single column. Order: DemoBanner → overview → risk panel → sticky horizontal `ReportSectionNav` (scrollable pills with status dots) → sections.
- At `lg` and above: a `grid-cols-[240px_1fr]` grid. The sticky left nav lists the sections and holds the download button; overview and risk sit side by side on top.
- The evidence drawer is a `Sheet`: `side="bottom"` below `md`, `side="right"` otherwise. It shows every `SourceRef` field with labels, a `VerificationBadge` with a one-sentence explanation of the status, and document thumbnails. Opening a document calls `useEvidenceUrl` and then `window.open` on the returned URL.
- Loading shows `VehicleReportSkeleton`, which matches the final layout's shape. 404 shows a designed not-found card. Other errors show a retry card.

- [ ] **Step 1: Write failing tests:**
  - `sectionStatus(high, "mileage") === "critical"`;
  - `sectionStatus(low, "accidents") === "empty"`;
  - `RiskSummaryPanel` with the high fixture renders 2 reasons as links to `#mileage` and `#accidents`;
  - the low fixture shows the exact Low risk caveat;
  - clicking `SourceButton` opens a drawer showing `DEMO Auction Records Japan`, the record date, the retrieval date, the source reference and `Verified`;
  - the skeleton has `aria-busy="true"`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(frontend): report shell with risk verdict and evidence drawer`.

### Task 9: Preview and demo unlock

**Files:**
- Create: `frontend/src/components/report/{LockedSectionCard,UnlockPanel}.tsx` + `unlock.test.tsx`
- Modify: `frontend/src/components/report/ReportView.tsx`

**Interfaces:**
- Consumes: `useUnlockReport`, `VehicleReport` with `access: "preview"`, `price`.
- Produces:
  - `LockedSectionCard({ title; count: number; icon })` shows `{count} records found` with a lock icon. When the count is 0 it shows `No records found in connected sources`.
  - `UnlockPanel({ price; onUnlock; pending })` shows the price, plus `Placeholder pricing` when `is_placeholder`, the line `Free preview. You are only charged when records are found.`, and an `Unlock full report` button.

Behaviour:
- A preview shows the overview, summary counts, sources with their states, locked cards for each gated section, and `UnlockPanel`. It does not show a risk badge.
- On a successful unlock, show the toast `Demo unlock — no payment was taken.` and render the full report without a page reload.
- A refresh keeps the full report; the cookie does this, and the Task 4 handler tests cover it.

- [ ] **Step 1: Write failing tests:**
  - the preview renders locked cards with counts from `summary` and no `VehicleRiskBadge`;
  - clicking unlock calls the unlock endpoint, then shows the toast text and the risk panel;
  - `price: null` renders no `UnlockPanel`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(frontend): free preview with demo unlock`.

### Task 10: Country history and mileage intelligence

**Files:**
- Create: `frontend/src/components/report/{CountryHistoryTimeline,VehicleJourneyMap,MileageHistoryChart,MileageAnomalyCard,MileageReadingsTable,MileageSection,CountrySection}.tsx` + `countries-mileage.test.tsx`

**Interfaces:**
- Consumes: `FullReport["countries" | "journey" | "mileage"]`, `SourceButton`, `CountryFlag`, `NoDataState`.
- Produces:
  - `VehicleJourneyMap({ countries; journey })` is a horizontal strip. Countries that appear in `journey` are connected in date order by arrows labelled `Export · 14 Mar 2023`. Countries with records but no journey event render after a divider as unconnected chips under `Other countries with records`, so no route is inferred. Below `sm` the strip is vertical.
  - `CountryHistoryTimeline({ countries })` renders one card per country: flag, name, record count, earliest/latest dates, and record-type chips.
  - `MileageHistoryChart({ readings; anomalies })` is a Recharts `LineChart` of `value_km` against a time-scaled X axis (`type="number"`, `scale="time"`). Anomalous points are amber with an `⚠` label. The tooltip shows the date, `formatKm(value_km)`, the original value and unit when not km, and the source organization. It uses `ResponsiveContainer` with a height of 280 on mobile and 340 on desktop. It is loaded with `next/dynamic` (`ssr:false`) and a skeleton fallback.
  - `MileageAnomalyCard({ anomaly; readings })` shows the exact anomaly sentence, the two readings with dates and sources, and the line `This may have an innocent explanation (e.g. instrument cluster replacement or a recording error). Ask the seller for documentation and check the odometer.`
  - `MileageReadingsTable({ readings; anomalyReadingIds })` columns: Date, Reading (original), Kilometres, Country, Source (`SourceButton`), Status (`VerificationBadge`). Rows in an anomaly get an amber left border. Below `md` the table becomes stacked cards.
  - `MileageSection` order: anomaly cards → confidence line (`Mileage confidence: {level} — {confidence_reason}`) → chart → table. With 0 readings it shows `NoDataState`.

- [ ] **Step 1: Write failing tests:**
  - journey for high shows `Japan` → `Kenya` connected, with the label containing `Export`;
  - a fixture with a third country that has records but no journey event renders it under `Other countries with records` and not as connected;
  - the anomaly card for high shows the exact sentence plus `92,000 km` and `54,000 km`;
  - the readings table for medium shows `38,214 mi` and `61,499 km` (fixture `value_km` = round(38214 × 1.609344));
  - zero readings renders the `NoDataState` sentences.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(frontend): country journey and mileage intelligence`.

### Task 11: Accidents, ownership, service, import/export, sources

**Files:**
- Create: `frontend/src/components/report/{AccidentHistoryTimeline,AccidentDamageDiagram,OwnershipTimeline,ServiceHistoryTable,ImportHistoryTimeline,DataSourceCard,DataSourcesSection,LimitationsSection}.tsx` + `history-sections.test.tsx`
- Modify: `frontend/src/components/report/ReportView.tsx` (mount all sections in spec order: overview, risk, countries, mileage, accidents, ownership, service, import_export, sources)

**Interfaces:**
- Produces:
  - `AccidentDamageDiagram({ zones: { zone; severity }[]; selectedZone?: Zone; onSelect?(zone: Zone | null): void })`. It is an inline SVG top-down car with zone paths `front, rear, left, right, roof` and a separate `undercarriage` inset. Fills: none → `surface` with a border; minor → `#FDE68A`; moderate → `#F59E0B`; severe → `critical`. Each zone is a `<button>`-role element with `aria-label="{Zone}: {severity or no recorded damage}"`, and the legend sits below.
  - `AccidentHistoryTimeline({ accidents })` renders cards in reverse-chronological order. Each card shows: date, country flag, damage category, severity badge, `Structural damage: Yes/No/Not recorded`, `Airbags deployed: Yes/No/Not recorded`, an evidence-kind chip (`Recorded accident evidence` with a FileText icon, or `Physical inspection finding` with a ScanSearch icon), document thumbnails, `SourceButton` and `VerificationBadge`. The diagram shows the union of zones across accidents; selecting a zone filters the cards.
  - `OwnershipTimeline({ ownership })` renders a vertical timeline of events with dates and countries, and a header `{change_count} recorded ownership changes`. For `counts_only` it adds: `Previous owners' personal details are not shown. Kenyan data protection law requires a lawful basis to disclose them.` For `not_authorized` it shows only that note plus `NoDataState`.
  - `ServiceHistoryTable({ service })` columns: Date, Mileage, Provider, Country, Category, Parts replaced, Documents, Source. Each gap is inserted chronologically as a dashed row reading `No service records found for {months} months ({from} – {to}). This does not mean the vehicle was not serviced.`
  - `ImportHistoryTimeline({ events })` renders a chronological vertical timeline with an icon per event type (auction Gavel, export_certificate FileCheck, shipment Ship, arrival Anchor, pre_export_inspection ClipboardCheck, kenya_inspection ShieldCheck, kenya_registration BadgeCheck).
  - `DataSourceCard({ source })` shows the organization, country flag, kind (`API` / `File import` / `Manual record`), `ProviderStatusIndicator`, records contributed and last retrieved date.
  - `DataSourcesSection` shows a grid of `DataSourceCard`s plus a status legend.
  - `LimitationsSection({ limitations })` is an always-visible list.
  - Every section receiving an empty array renders `NoDataState` with the unavailable providers (sources where `state ∈ {unavailable, timed_out}`).

- [ ] **Step 1: Write failing tests:**
  - for high, the damage diagram has `aria-label` `Front: severe` and `Left: moderate`, and `Rear: no recorded damage`;
  - clicking the Front zone filters to the 2022 accident;
  - the accident card shows `Structural damage: Yes` and `Recorded accident evidence`;
  - the medium accident shows `Physical inspection finding`;
  - the ownership `counts_only` note is present and no element contains the word `name:`;
  - the medium service table contains the gap row with `26 months` and `This does not mean the vehicle was not serviced.`;
  - the low accidents section renders `NoDataState`, and the high sources section shows `Unavailable` for `DEMO UK Roadworthiness Records`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(frontend): accident, ownership, service, import and source sections`.

### Task 12: Print/PDF report, download button, QR verification page

**Files:**
- Create: `frontend/src/app/reports/[reportId]/print/page.tsx`, `frontend/src/app/reports/[reportId]/print/print.css`
- Create: `frontend/src/components/report/{ReportDownloadButton,ReportQrCode,PrintReport}.tsx` + `print.test.tsx`
- Create: `frontend/src/app/verify/[reportId]/page.tsx` + `frontend/src/components/report/VerificationResult.tsx`

**Interfaces:**
- Consumes: `apiFetch` (server side, forwarding the incoming `cookie` header via `headers()`), `VehicleReportSchema`, `VerificationResultSchema`, `siteUrl()`.
- Produces:
  - `ReportDownloadButton({ reportId; access })` is shown only when `access === "full"`. It opens `/reports/{id}/print?autoprint=1` in a new tab.
  - `ReportQrCode({ reportId })` renders a `QRCodeSVG` encoding `siteUrl() + "/verify/" + reportId` at 96 px, with the URL printed beneath it.
  - `PrintReport({ report: FullReport })` is a server-renderable A4 layout. Page 1 has the branding header (logo, `Vehicle History Report`, report ID, generated date, QR), a DEMO watermark band when `is_demo`, the vehicle overview, the risk verdict with reasons and physical checks, and the summary counts. Later pages cover countries and journey, the mileage table with an inline SVG sparkline (no Recharts in print), accidents with a static damage diagram, ownership, service, import/export, sources, and limitations with a disclaimer. The footer on every page reads `AutoTrace · Report {id} · Page X of Y` via CSS `@page` counters.
  - Print CSS: `@page { size: A4; margin: 16mm 14mm }`, `break-inside: avoid` on cards, no shadows, black-on-white text with colour kept only for status, links show their URL.
  - When the report is in preview access, the print page shows `Unlock the full report to download the PDF.` with a link back.
  - `?autoprint=1` triggers `window.print()` after fonts load (`document.fonts.ready`) in a tiny client component.
  - The verify page shows the report ID, masked identifier, make/model/year, generated date, and a status badge: `valid` gets `This report was issued by AutoTrace.`, `superseded` gets `A newer report exists for this vehicle`, `revoked` is shown in red. A demo report shows a demo note. An unknown ID shows `No AutoTrace report has this ID. Check the code and try again.`

- [ ] **Step 1: Write failing tests:**
  - `PrintReport` for high contains the report ID, the QR `svg`, the anomaly sentence, `DEMO` and every section heading;
  - `ReportDownloadButton` is absent for preview;
  - `VerificationResult` for `superseded` shows the superseded text;
  - the unknown-ID text renders on a 404.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Run the e2e smoke manually: `npx playwright test` with a temporary spec that saves `page.pdf()` of `/reports/ATK-SMPL-0001/print` to the scratchpad. Open the PDF and check visually for broken page breaks, missing fonts or a clipped QR code. Fix any found.
- [ ] **Step 6:** Commit `feat(frontend): printable PDF report and QR verification page`.

### Task 13: Public website pages

**Files:**
- Create: `frontend/src/app/(marketing)/{layout,page}.tsx`, `how-it-works/page.tsx`, `pricing/page.tsx`, `about/page.tsx`, `contact/page.tsx`, `faq/page.tsx`
- Create: `frontend/src/app/(auth)/{layout.tsx,login/page.tsx,register/page.tsx}`
- Create: `frontend/src/components/marketing/{Hero,HowItWorksSteps,ReportRevealsGrid,SampleReportPreview,BenefitsList,PricingPlans,FaqList,ContactForm,AuthForm}.tsx` + `marketing.test.tsx`
- Create: `frontend/src/lib/faq.ts`
- Modify: `frontend/src/lib/pricing.ts` (created in Task 4)

**Interfaces:**
- Produces:
  - `PRICING_PLANS: { id: "single" | "pack5" | "dealer"; name: string; price_kes: number | null; unit: string; features: string[] }[]` with placeholders: single 1,500, pack5 6,000, dealer `null` ("Contact us").
  - `PREVIEW_PRICE` from the single plan.
  - `FAQ_ITEMS: { q: string; a: string }[]`, shared by the homepage and `/faq`. The FAQ must cover:
    - where to find a chassis number;
    - VIN vs chassis number;
    - what "no records" means;
    - how risk is classified;
    - payment only when records are found;
    - data protection and owners' privacy;
    - correcting a record;
    - verifying a PDF via its QR code;
    - that demo data is fictional.

Pages:
- **Home.** In order:
  - Hero (navy background, exact headline/supporting text, `VehicleSearchForm variant="hero"` with `id="search"`, sample identifiers `Try a demo: NZE161-7012345` as clickable chips that fill the form);
  - how it works (4 steps);
  - what the report reveals (8 tiles matching the report sections);
  - sample report (a static, non-interactive mini-render of overview + risk + mileage anomaly from the high fixture, linking to `/reports/ATK-SMPL-0001`);
  - benefits;
  - pricing (`PricingPlans` with the `Placeholder pricing` label);
  - FAQ (first 5 items, accordion) → link to `/faq`;
  - footer.
- **How It Works.** Search → identify → check sources → report. A "What we can and cannot tell you" panel covers limitations. The progress steps are shown verbatim.
- **Pricing.** The full `PricingPlans`, a "Free preview, pay only when records are found" explainer, and the payment methods `M-Pesa and card (coming soon)`.
- **About.** The mission, the honesty principles (sources shown, unavailable shown, no fraud claims, privacy) and the data protection commitment. No team or statistics.
- **Contact.** `ContactForm` (name, email, optional phone, topic select: General / Data correction / Partnership / Dealer accounts, message 20–2000 characters) validated with Zod. It submits to demo `/contact` and shows `Demo — your message was not sent.`
- **Login / Register.** `AuthForm` in login or register mode (register: name, email, password ≥ 12 characters, confirm password, consent checkbox linking to a privacy note). Submit shows `Accounts are not available in the demo yet.` All pages get route `metadata` (title, description).

- [ ] **Step 1: Write failing tests:**
  - the home page renders the exact headline, supporting text and CTA;
  - clicking the demo chip fills the identifier input with `NZE161-7012345`;
  - `PricingPlans` shows `KES 1,500` and `Placeholder pricing`;
  - the contact form rejects a 5-character message;
  - register rejects mismatched passwords;
  - no page contains the strings `fraud`, `fake`, `reports run` or `trusted by` (render each page component and assert on `document.body.textContent`).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(frontend): public website pages`.

### Task 14: End-to-end journeys, accessibility and responsive verification

**Files:**
- Create: `frontend/e2e/{journey-high,journey-low-medium,search-edge-cases,report-preview-unlock,print-verify,a11y,responsive}.spec.ts`
- Modify: `README.md` (repo root) — how to run locally, with Docker, and the tests; the demo identifiers; a statement that all data is fictional.

**Interfaces:**
- Consumes: everything. Playwright runs against the production build with `DEMO_MODE=true` and `DEMO_STEP_MS=150`.

- [ ] **Step 1: Write the journey specs** (both projects, desktop and mobile):
  - **journey-high:**
    1. home → type `nze161–7012345` → Check Vehicle History;
    2. see `Validating vehicle identifier`, then `Unavailable` for the UK provider;
    3. land on `/reports/ATK-7Q4M-2X9D` in preview;
    4. unlock → toast;
    5. `High risk` visible;
    6. click the mileage reason → `#mileage` in view, with the anomaly sentence visible;
    7. open a source → drawer shows `DEMO Auction Records Japan`;
    8. reload → still full.
  - **journey-low-medium:**
    - `ZRE142-1234567` → after unlock, `Low risk` and the caveat sentence;
    - `ZZZDEM12345678901` → `Medium risk`, a gap row and `mi` readings.
  - **search-edge-cases:**
    - `hello` → inline error, URL unchanged;
    - a VIN with `O` → error mentioning `I, O and Q`;
    - `ABC12-123456` → no_match page with the prefilled form;
    - `GRX130-6000001` → pick candidate A → report `ATK-5FZQ-1N8S`;
    - `KGC10-9999999` → `Insufficient data`, and no unlock panel;
    - `/search/srch_garbage`, `/reports/NOPE` and `/verify/NOPE` → designed not-found text;
    - poll interruption: `page.route` aborts the second `GET /searches/*` → `Connection lost — retrying…` appears, then the report loads.
  - **print-verify:**
    - after unlock, the Download PDF button opens the print page containing the report ID and QR;
    - `page.pdf()` succeeds;
    - `/verify/ATK-7Q4M-2X9D` shows `NZE•••-••••345` and `This report was issued by AutoTrace.`
  - **a11y:** `AxeBuilder` on `/`, `/pricing`, `/faq`, the progress page mid-search, the full high report, the print page and the verify page → zero `serious`/`critical` violations. A keyboard-only pass from the home search through submit and section nav to opening and closing the evidence drawer (Escape).
  - **responsive:** at a 320×640 viewport, for the home page and the full high and medium reports, `document.documentElement.scrollWidth <= 320`. The VIN and source reference stay visible or truncate with a working copy button.
- [ ] **Step 2:** Run `npm run test:e2e` — fix failures at their root cause in the owning component (no `waitForTimeout`, no test-only branches in app code).
- [ ] **Step 3:** Full verification: `npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e`. All pass. Record the counts in the final report.
- [ ] **Step 4:** Visual review. Take Playwright screenshots of home, progress, preview, full report (desktop + mobile), print and verify into the scratchpad. Check them against spec §12–§13 for spacing, alignment, type scale, colour meaning and consistent badges. Fix the issues found.
- [ ] **Step 5:** Update the README. Commit `test(frontend): end-to-end journeys, accessibility and responsive checks`.
