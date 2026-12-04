/**
 * v1 API contract. Single source of truth for the demo API and every UI component.
 * Mirrors docs/superpowers/specs/2026-12-04-autotrace-design.md section 7.
 * Keys are snake_case on purpose; there is no camelCase mapping layer.
 */
import { z } from "zod";
import { identifierError, normalizeIdentifier } from "@/lib/identifiers";

// Primitives

const DateString = z.iso.date();
const Timestamp = z.iso.datetime();
const CountryCode = z.string().regex(/^[A-Z]{2}$/, "Expected ISO 3166-1 alpha-2 code");

export const VerificationStatusSchema = z.enum([
  "verified",
  "unverified",
  "pending_review",
  "disputed",
]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const SectionKeySchema = z.enum([
  "overview",
  "risk",
  "countries",
  "mileage",
  "accidents",
  "ownership",
  "service",
  "import_export",
  "sources",
]);
export type SectionKey = z.infer<typeof SectionKeySchema>;

export const ProviderStateSchema = z.enum([
  "pending",
  "querying",
  "completed",
  "no_records",
  "unavailable",
  "timed_out",
  "not_applicable",
]);
export type ProviderState = z.infer<typeof ProviderStateSchema>;

export const SourceRefSchema = z.object({
  source_record_id: z.string(),
  provider_id: z.string(),
  organization: z.string(),
  record_date: DateString,
  retrieved_at: Timestamp,
  verification_status: VerificationStatusSchema,
  evidence_count: z.number().int().nonnegative(),
  source_reference: z.string(),
});
export type SourceRef = z.infer<typeof SourceRefSchema>;

export const EvidenceDocumentSchema = z.object({
  id: z.string(),
  kind: z.enum(["photo", "auction_sheet", "inspection_report", "invoice", "certificate", "other"]),
  title: z.string(),
  mime_type: z.string(),
  thumbnail_url: z.string().nullable(),
});
export type EvidenceDocument = z.infer<typeof EvidenceDocumentSchema>;

export const PriceSchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: z.literal("KES"),
  is_placeholder: z.boolean(),
});
export type Price = z.infer<typeof PriceSchema>;

// Searches (spec 7.1, 7.2)

export const CreateSearchRequestSchema = z.object({
  identifier: z
    .string()
    .superRefine((raw, ctx) => {
      const message = identifierError(raw);
      if (message !== null) ctx.addIssue({ code: "custom", message });
    })
    .transform(normalizeIdentifier),
  engine_number: z
    .string()
    .trim()
    .max(30, "Engine number must be 30 characters or fewer.")
    .optional(),
  registration_number: z
    .string()
    .trim()
    .max(12, "Registration number must be 12 characters or fewer.")
    .optional(),
});
export type CreateSearchRequest = z.input<typeof CreateSearchRequestSchema>;

export const SearchStatusSchema = z.enum([
  "queued",
  "running",
  "needs_confirmation",
  "completed",
  "no_match",
  "failed",
]);
export type SearchStatus = z.infer<typeof SearchStatusSchema>;

export const CreateSearchResponseSchema = z.object({
  search_id: z.string(),
  status: SearchStatusSchema,
  is_demo: z.boolean(),
});
export type CreateSearchResponse = z.infer<typeof CreateSearchResponseSchema>;

export const SearchStepSchema = z.object({
  key: z.enum(["validating", "identifying", "country_records", "mileage", "accidents", "report"]),
  label: z.string(),
  state: z.enum(["pending", "active", "done", "skipped", "failed"]),
});
export type SearchStep = z.infer<typeof SearchStepSchema>;

export const SearchProviderSchema = z.object({
  provider_id: z.string(),
  name: z.string(),
  country: CountryCode,
  state: ProviderStateSchema,
  records_found: z.number().int().nonnegative().optional(),
  message: z.string().optional(),
});
export type SearchProvider = z.infer<typeof SearchProviderSchema>;

export const SearchCandidateSchema = z.object({
  vehicle_id: z.string(),
  make: z.string(),
  model: z.string(),
  year: z.number().int().nullable(),
  engine_number_masked: z.string().nullable(),
});
export type SearchCandidate = z.infer<typeof SearchCandidateSchema>;

export const SearchSchema = z.object({
  search_id: z.string(),
  status: SearchStatusSchema,
  identifier: z.string(),
  steps: z.array(SearchStepSchema),
  providers: z.array(SearchProviderSchema),
  candidates: z.array(SearchCandidateSchema),
  report_id: z.string().nullable(),
  is_demo: z.boolean(),
});
export type Search = z.infer<typeof SearchSchema>;

export const ConfirmSearchRequestSchema = z.object({
  vehicle_id: z.string().min(1),
});
export type ConfirmSearchRequest = z.infer<typeof ConfirmSearchRequestSchema>;

// Report (spec 7.3, 7.3a)

const Severity3 = z.enum(["minor", "moderate", "severe"]);

const RiskSchema = z.object({
  level: z.enum(["low", "medium", "high", "insufficient_data"]),
  headline: z.string(),
  reasons: z.array(
    z.object({
      code: z.string(),
      severity: z.enum(["info", "warning", "critical"]),
      text: z.string(),
      section: SectionKeySchema,
      source_record_ids: z.array(z.string()),
    }),
  ),
  // Stable snake_case `code` next to English `text`, so checks can be translated and tracked.
  physical_checks: z
    .array(z.object({ code: z.string().min(1), text: z.string() }))
    .refine((checks) => new Set(checks.map((c) => c.code)).size === checks.length, {
      message: "Physical check codes must be unique",
    }),
  methodology_version: z.string(),
});

const CountrySummarySchema = z.object({
  country: CountryCode,
  records: z.number().int().nonnegative(),
  earliest_event: DateString.nullable(),
  latest_event: DateString.nullable(),
  record_types: z.array(SectionKeySchema),
});

const JourneyLegSchema = z.object({
  from_country: CountryCode,
  to_country: CountryCode,
  event: z.enum(["export", "import"]),
  date: DateString,
  source: SourceRefSchema,
});

const MileageSchema = z.object({
  readings: z.array(
    z.object({
      id: z.string(),
      date: DateString,
      value: z.number().nonnegative(),
      unit: z.enum(["km", "mi"]),
      value_km: z.number().nonnegative(),
      country: CountryCode,
      context: z.string(),
      source: SourceRefSchema,
    }),
  ),
  anomalies: z.array(
    z.object({
      id: z.string(),
      type: z.enum(["decrease", "implausible_rate", "unit_ambiguity"]),
      reading_ids: z.array(z.string()),
      explanation: z.string(),
    }),
  ),
  confidence: z.enum(["high", "medium", "low", "none"]),
  confidence_reason: z.string(),
});

const AccidentSchema = z.object({
  id: z.string(),
  date: DateString,
  country: CountryCode,
  damage_category: z.string(),
  severity: z.enum(["minor", "moderate", "severe", "unknown"]),
  zones: z.array(
    z.object({
      zone: z.enum(["front", "rear", "left", "right", "roof", "undercarriage"]),
      severity: Severity3,
    }),
  ),
  structural_damage: z.boolean().nullable(),
  airbag_deployed: z.boolean().nullable(),
  evidence_kind: z.enum(["recorded", "physical_inspection"]),
  description: z.string(),
  documents: z.array(EvidenceDocumentSchema),
  source: SourceRefSchema,
});

const OwnershipSchema = z.object({
  access: z.enum(["full", "counts_only", "not_authorized"]),
  change_count: z.number().int().nonnegative().nullable(),
  events: z.array(
    z.object({
      id: z.string(),
      date: DateString,
      country: CountryCode,
      event: z.enum([
        "first_registration",
        "transfer",
        "export_deregistration",
        "import_registration",
      ]),
      source: SourceRefSchema,
    }),
  ),
});

const ServiceSchema = z.object({
  records: z.array(
    z.object({
      id: z.string(),
      date: DateString,
      mileage_km: z.number().nonnegative().nullable(),
      provider_name: z.string(),
      country: CountryCode,
      category: z.string(),
      parts_replaced: z.array(z.string()),
      documents: z.array(EvidenceDocumentSchema),
      source: SourceRefSchema,
    }),
  ),
  gaps: z.array(
    z.object({ from: DateString, to: DateString, months: z.number().int().nonnegative() }),
  ),
});

const ImportExportEventSchema = z.object({
  id: z.string(),
  date: DateString,
  country: CountryCode,
  event: z.enum([
    "auction",
    "export_certificate",
    "shipment",
    "arrival",
    "pre_export_inspection",
    "kenya_inspection",
    "kenya_registration",
  ]),
  description: z.string(),
  documents: z.array(EvidenceDocumentSchema),
  source: SourceRefSchema,
});

const ReportVehicleSchema = z.object({
  vehicle_id: z.string(),
  make: z.string(),
  model: z.string(),
  year: z.number().int().nullable(),
  chassis_number: z.string(),
  vin: z.string().nullable(),
  engine_number: z.string().nullable(),
  engine_capacity_cc: z.number().int().positive().nullable(),
  fuel_type: z.string().nullable(),
  transmission: z.string().nullable(),
  body_type: z.string().nullable(),
  colour: z.string().nullable(),
  country_of_origin: CountryCode.nullable(),
  photo: z.object({ url: z.string(), source: SourceRefSchema }).nullable(),
});

const ReportSummarySchema = z.object({
  mileage_observations: z.number().int().nonnegative(),
  accidents: z.number().int().nonnegative(),
  // `null` when the source does not share ownership data, which is not the same as zero changes.
  ownership_changes: z.number().int().nonnegative().nullable(),
  service_records: z.number().int().nonnegative(),
  countries_with_records: z.number().int().nonnegative(),
  verified_events: z.number().int().nonnegative(),
});

const ReportSourceSchema = z.object({
  provider_id: z.string(),
  organization: z.string(),
  country: CountryCode,
  kind: z.enum(["api", "file_import", "manual"]),
  state: ProviderStateSchema,
  records_contributed: z.number().int().nonnegative(),
  last_retrieved_at: Timestamp.nullable(),
});

const reportBase = {
  report_id: z.string(),
  generated_at: Timestamp,
  is_demo: z.boolean(),
  vehicle: ReportVehicleSchema,
  summary: ReportSummarySchema,
  sources: z.array(ReportSourceSchema),
  price: PriceSchema.nullable(),
};

const PreviewReportSchema = z.object({
  ...reportBase,
  access: z.literal("preview"),
  risk: z.null(),
  countries: z.null(),
  journey: z.null(),
  mileage: z.null(),
  accidents: z.null(),
  ownership: z.null(),
  service: z.null(),
  import_export: z.null(),
  limitations: z.null(),
});

export const FullReportSchema = z.object({
  ...reportBase,
  access: z.literal("full"),
  risk: RiskSchema,
  countries: z.array(CountrySummarySchema),
  journey: z.array(JourneyLegSchema),
  mileage: MileageSchema,
  accidents: z.array(AccidentSchema),
  ownership: OwnershipSchema,
  service: ServiceSchema,
  import_export: z.array(ImportExportEventSchema),
  limitations: z.array(z.string()),
});

export const VehicleReportSchema = z.discriminatedUnion("access", [
  PreviewReportSchema,
  FullReportSchema,
]);
export type VehicleReport = z.infer<typeof VehicleReportSchema>;
export type FullReport = Extract<VehicleReport, { access: "full" }>;
export type PreviewReport = Extract<VehicleReport, { access: "preview" }>;

// Other endpoints (spec 7.4)

export const VerificationResultSchema = z.object({
  report_id: z.string(),
  identifier_masked: z.string(),
  make: z.string(),
  model: z.string(),
  year: z.number().int().nullable(),
  generated_at: Timestamp,
  status: z.enum(["valid", "superseded", "revoked"]),
  is_demo: z.boolean(),
});
export type VerificationResult = z.infer<typeof VerificationResultSchema>;

export const EvidenceUrlSchema = z.object({
  url: z.string(),
  expires_at: Timestamp,
});
export type EvidenceUrl = z.infer<typeof EvidenceUrlSchema>;

export const CONTACT_TOPICS = ["general", "data_correction", "partnership", "dealer"] as const;

export const ContactRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your name (at least 2 characters).")
    .max(80, "Name must be 80 characters or fewer."),
  email: z.email("Enter a valid email address, e.g. name@example.com."),
  phone: z.string().trim().max(20, "Phone number must be 20 characters or fewer.").optional(),
  topic: z.enum(CONTACT_TOPICS, "Choose a topic."),
  message: z
    .string()
    .trim()
    .min(20, "Your message must be at least 20 characters.")
    .max(2000, "Your message must be 2,000 characters or fewer."),
});
export type ContactRequest = z.infer<typeof ContactRequestSchema>;

export const ContactResponseSchema = z.object({
  ok: z.literal(true),
  is_demo: z.boolean(),
});
export type ContactResponse = z.infer<typeof ContactResponseSchema>;

// Errors (spec 7 conventions, 7.1)

export const ApiErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.array(z.string())).optional(),
    retry_after_seconds: z.number().nonnegative().optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;
