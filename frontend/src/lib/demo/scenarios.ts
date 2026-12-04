/**
 * Phase 1 demo scenarios (spec section 15). Every vehicle, record, provider and document is fictional.
 * Fixtures are validated against the v1 contract when this module loads, so a broken fixture
 * fails fast instead of reaching the UI.
 */
import {
  VehicleReportSchema,
  type EvidenceDocument,
  type FullReport,
  type SearchCandidate,
  type SearchProvider,
} from "@/lib/api/schemas";
import { maskIdentifier } from "@/lib/identifiers";
import { SAMPLE_REPORT_ID } from "@/lib/sample-report";
import confirmAJson from "./fixtures/confirm-a.json";
import confirmBJson from "./fixtures/confirm-b.json";
import highJson from "./fixtures/high-risk.json";
import insufficientJson from "./fixtures/insufficient.json";
import lowJson from "./fixtures/low-risk.json";
import mediumJson from "./fixtures/medium-risk.json";

export type ScenarioKey = "high" | "low" | "medium" | "confirm" | "insufficient";

export { SAMPLE_REPORT_ID };

export interface CandidateOption {
  candidate: SearchCandidate;
  report_id: string;
}

export interface Scenario {
  key: ScenarioKey;
  /** Normalized identifier that selects this scenario. */
  identifier: string;
  /** Report produced on completion; `null` when the user must first pick a candidate. */
  report_id: string | null;
  /** Vehicles offered when the identifier matches more than one (empty otherwise). */
  candidates: readonly CandidateOption[];
}

function parseFixture(raw: unknown): FullReport {
  const report = VehicleReportSchema.parse(raw);
  if (report.access !== "full")
    throw new Error(`Demo fixture ${report.report_id} must be stored in full`);
  return report;
}

const high = parseFixture(highJson);
const low = parseFixture(lowJson);
const medium = parseFixture(mediumJson);
const insufficient = parseFixture(insufficientJson);
const confirmA = parseFixture(confirmAJson);
const confirmB = parseFixture(confirmBJson);

/** Full fixtures keyed by report ID. The sample report is the high-risk fixture under its own ID. */
export const REPORT_FIXTURES: Readonly<Record<string, FullReport>> = Object.freeze(
  Object.fromEntries(
    [
      high,
      low,
      medium,
      insufficient,
      confirmA,
      confirmB,
      { ...high, report_id: SAMPLE_REPORT_ID },
    ].map((r) => [r.report_id, r]),
  ),
);

export function getReportFixture(reportId: string): FullReport | null {
  return Object.hasOwn(REPORT_FIXTURES, reportId) ? (REPORT_FIXTURES[reportId] ?? null) : null;
}

function candidateFrom(report: FullReport): CandidateOption {
  const { vehicle } = report;
  return {
    candidate: {
      vehicle_id: vehicle.vehicle_id,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      engine_number_masked:
        vehicle.engine_number === null ? null : maskIdentifier(vehicle.engine_number),
    },
    report_id: report.report_id,
  };
}

function identifierOf(report: FullReport): string {
  return report.vehicle.vin ?? report.vehicle.chassis_number;
}

export const SCENARIOS: Readonly<Record<ScenarioKey, Scenario>> = {
  high: { key: "high", identifier: identifierOf(high), report_id: high.report_id, candidates: [] },
  low: { key: "low", identifier: identifierOf(low), report_id: low.report_id, candidates: [] },
  medium: {
    key: "medium",
    identifier: identifierOf(medium),
    report_id: medium.report_id,
    candidates: [],
  },
  confirm: {
    key: "confirm",
    identifier: confirmA.vehicle.chassis_number,
    report_id: null,
    candidates: [candidateFrom(confirmA), candidateFrom(confirmB)],
  },
  insufficient: {
    key: "insufficient",
    identifier: identifierOf(insufficient),
    report_id: insufficient.report_id,
    candidates: [],
  },
};

export function scenarioForIdentifier(normalized: string): ScenarioKey | "no_match" {
  const match = Object.values(SCENARIOS).find((s) => s.identifier === normalized);
  return match?.key ?? "no_match";
}

/** Reports that can be bought: never the free sample, never when there is too little data to assess. */
export function isSellable(report: FullReport): boolean {
  return report.report_id !== SAMPLE_REPORT_ID && report.risk.level !== "insufficient_data";
}

/** Providers shown while searching before a vehicle is identified, and for identifiers with no match. */
export const DEFAULT_PROVIDERS: readonly Omit<SearchProvider, "state">[] = [
  { provider_id: "demo-jp-auction", name: "DEMO Auction Records Japan", country: "JP" },
  { provider_id: "demo-jp-service", name: "DEMO Japan Service Records", country: "JP" },
  { provider_id: "demo-jp-export", name: "DEMO Japan Export Certification", country: "JP" },
  { provider_id: "demo-uk-mot", name: "DEMO UK Roadworthiness Records", country: "GB" },
  { provider_id: "demo-ke-inspection", name: "DEMO Kenya Inspection Records", country: "KE" },
  { provider_id: "demo-ke-registry", name: "DEMO Kenya Vehicle Registry", country: "KE" },
];

// Evidence documents

export interface EvidenceFile {
  /** Vehicle the illustration depicts, or `null` for a generic document that fits any vehicle. */
  vehicle_id: string | null;
  /** Whether the illustration shows damage or repairs; only reports with accidents may link it. */
  shows_damage: boolean;
}

/** Illustrations under `public/demo-evidence/`, each stamped "DEMO DOCUMENT — fictional". */
export const EVIDENCE_FILES: Readonly<Record<string, EvidenceFile>> = {
  "auction-sheet-fielder.svg": { vehicle_id: high.vehicle.vehicle_id, shows_damage: true },
  "damage-front-fielder.svg": { vehicle_id: high.vehicle.vehicle_id, shows_damage: true },
  "auction-sheet-axio.svg": { vehicle_id: low.vehicle.vehicle_id, shows_damage: false },
  "auction-sheet-markx.svg": { vehicle_id: confirmA.vehicle.vehicle_id, shows_damage: false },
  "inspection-report-japan.svg": { vehicle_id: null, shows_damage: false },
  "inspection-report-kenya.svg": { vehicle_id: null, shows_damage: false },
  "service-invoice.svg": { vehicle_id: null, shows_damage: false },
  "export-certificate.svg": { vehicle_id: null, shows_damage: false },
};

const EVIDENCE_PATH = "/demo-evidence/";

/**
 * File that illustrates a document, taken from the fixture's `thumbnail_url` so each document
 * names its own file; `null` when it does not point at a catalogued illustration.
 */
export function evidenceFileFor(document: EvidenceDocument): string | null {
  const url = document.thumbnail_url;
  if (url === null || !url.startsWith(EVIDENCE_PATH)) return null;
  const file = url.slice(EVIDENCE_PATH.length);
  return Object.hasOwn(EVIDENCE_FILES, file) ? file : null;
}

const EVIDENCE_DOCUMENTS: ReadonlyMap<string, EvidenceDocument> = new Map(
  Object.values(REPORT_FIXTURES).flatMap((r) =>
    [...r.accidents, ...r.service.records, ...r.import_export]
      .flatMap((x) => x.documents)
      .map((d) => [d.id, d]),
  ),
);

export function findEvidenceDocument(documentId: string): EvidenceDocument | null {
  return EVIDENCE_DOCUMENTS.get(documentId) ?? null;
}
