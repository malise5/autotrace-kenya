import { describe, expect, it } from "vitest";
import {
  ContactRequestSchema,
  CreateSearchRequestSchema,
  SearchSchema,
  VehicleReportSchema,
  VerificationResultSchema,
  type FullReport,
} from "./schemas";

const source = {
  source_record_id: "rec_1",
  provider_id: "demo-jp-auction",
  organization: "DEMO Auction Records Japan",
  record_date: "2019-03-02",
  retrieved_at: "2026-12-04T08:00:00Z",
  verification_status: "verified",
  evidence_count: 1,
  source_reference: "SHEET-123",
};

const vehicle = {
  vehicle_id: "veh_1",
  make: "Toyota",
  model: "Fielder",
  year: 2013,
  chassis_number: "NZE161-7012345",
  vin: null,
  engine_number: "1NZ-1234567",
  engine_capacity_cc: 1500,
  fuel_type: "Petrol",
  transmission: "CVT",
  body_type: "Wagon",
  colour: "Silver",
  country_of_origin: "JP",
  photo: null,
};

const summary = {
  mileage_observations: 2,
  accidents: 1,
  ownership_changes: 1,
  service_records: 1,
  countries_with_records: 2,
  verified_events: 3,
};

const sources = [
  {
    provider_id: "demo-jp-auction",
    organization: "DEMO Auction Records Japan",
    country: "JP",
    kind: "api",
    state: "completed",
    records_contributed: 4,
    last_retrieved_at: "2026-12-04T08:00:00Z",
  },
];

const doc = {
  id: "doc_1",
  kind: "auction_sheet",
  title: "Auction sheet",
  mime_type: "application/pdf",
  thumbnail_url: null,
};

const base = {
  report_id: "ATK-7Q4M-2X9D",
  generated_at: "2026-12-04T08:00:00Z",
  is_demo: true,
  vehicle,
  summary,
  sources,
};

const fullReport = {
  ...base,
  access: "full",
  price: { amount: 500, currency: "KES", is_placeholder: true },
  risk: {
    level: "medium",
    headline: "Records show a possible odometer inconsistency.",
    reasons: [
      {
        code: "mileage_decrease",
        severity: "warning",
        text: "A reading is higher than a later one.",
        section: "mileage",
        source_record_ids: ["rec_1"],
      },
    ],
    physical_checks: [
      { code: "inspect_front_chassis_rails", text: "Inspect front chassis rails for repair welds" },
    ],
    methodology_version: "1",
  },
  countries: [
    {
      country: "JP",
      records: 4,
      earliest_event: "2019-03-02",
      latest_event: null,
      record_types: ["mileage", "accidents"],
    },
  ],
  journey: [{ from_country: "JP", to_country: "KE", event: "export", date: "2020-01-10", source }],
  mileage: {
    readings: [
      {
        id: "r1",
        date: "2019-03-02",
        value: 80000,
        unit: "km",
        value_km: 80000,
        country: "JP",
        context: "Auction",
        source,
      },
    ],
    anomalies: [
      {
        id: "a1",
        type: "decrease",
        reading_ids: ["r1"],
        explanation: "Reading decreased.",
      },
    ],
    confidence: "medium",
    confidence_reason: "Two sources agree.",
  },
  accidents: [
    {
      id: "acc1",
      date: "2018-05-05",
      country: "JP",
      damage_category: "Body",
      severity: "minor",
      zones: [{ zone: "front", severity: "minor" }],
      structural_damage: null,
      airbag_deployed: false,
      evidence_kind: "recorded",
      description: "Minor front damage.",
      documents: [doc],
      source,
    },
  ],
  ownership: {
    access: "counts_only",
    change_count: 2,
    events: [],
  },
  service: {
    records: [
      {
        id: "s1",
        date: "2019-01-01",
        mileage_km: null,
        provider_name: "DEMO Garage",
        country: "JP",
        category: "Oil",
        parts_replaced: [],
        documents: [],
        source,
      },
    ],
    gaps: [{ from: "2019-01-01", to: "2020-01-01", months: 12 }],
  },
  import_export: [
    {
      id: "ie1",
      date: "2020-01-10",
      country: "JP",
      event: "export_certificate",
      description: "Export certificate issued.",
      documents: [doc],
      source,
    },
  ],
  limitations: ["Only connected sources were checked."],
};

const previewReport = {
  ...base,
  access: "preview",
  price: { amount: 500, currency: "KES", is_placeholder: true },
  risk: null,
  countries: null,
  journey: null,
  mileage: null,
  accidents: null,
  ownership: null,
  service: null,
  import_export: null,
  limitations: null,
};

describe("VehicleReportSchema", () => {
  it("parses a full report", () => {
    const parsed: FullReport = VehicleReportSchema.parse(fullReport) as FullReport;
    expect(parsed.access).toBe("full");
    expect(parsed.mileage.readings).toHaveLength(1);
  });

  it("parses a full report with null price", () => {
    expect(VehicleReportSchema.safeParse({ ...fullReport, price: null }).success).toBe(true);
  });

  it("parses a preview report", () => {
    expect(VehicleReportSchema.safeParse(previewReport).success).toBe(true);
  });

  it("rejects a preview with non-null mileage", () => {
    expect(
      VehicleReportSchema.safeParse({ ...previewReport, mileage: fullReport.mileage }).success,
    ).toBe(false);
  });

  it("rejects a full report with null risk", () => {
    expect(VehicleReportSchema.safeParse({ ...fullReport, risk: null }).success).toBe(false);
  });

  it("rejects an unknown verification status", () => {
    const bad = {
      ...fullReport,
      journey: [{ ...fullReport.journey[0], source: { ...source, verification_status: "maybe" } }],
    };
    expect(VehicleReportSchema.safeParse(bad).success).toBe(false);
  });

  it("accepts a null ownership count but not a negative one", () => {
    const withCount = (ownership_changes: number | null) =>
      VehicleReportSchema.safeParse({ ...fullReport, summary: { ...summary, ownership_changes } })
        .success;
    expect(withCount(null)).toBe(true);
    expect(withCount(0)).toBe(true);
    expect(withCount(-1)).toBe(false);
  });

  it("requires physical checks as uniquely coded objects", () => {
    const withChecks = (physical_checks: unknown) =>
      VehicleReportSchema.safeParse({
        ...fullReport,
        risk: { ...fullReport.risk, physical_checks },
      }).success;
    expect(withChecks(["Inspect front chassis rails for repair welds"])).toBe(false);
    expect(withChecks([{ code: "", text: "Inspect the rails" }])).toBe(false);
    expect(
      withChecks([
        { code: "inspect_rails", text: "Inspect the rails" },
        { code: "inspect_rails", text: "Inspect the rails again" },
      ]),
    ).toBe(false);
  });

  it("rejects a non-KES currency and malformed dates", () => {
    expect(
      VehicleReportSchema.safeParse({
        ...fullReport,
        price: { amount: 5, currency: "USD", is_placeholder: false },
      }).success,
    ).toBe(false);
    expect(
      VehicleReportSchema.safeParse({
        ...fullReport,
        countries: [{ ...fullReport.countries[0], earliest_event: "02/03/2019" }],
      }).success,
    ).toBe(false);
  });
});

describe("CreateSearchRequestSchema", () => {
  it("normalizes the identifier", () => {
    expect(CreateSearchRequestSchema.parse({ identifier: " nze161-7012345 " }).identifier).toBe(
      "NZE161-7012345",
    );
  });

  it("rejects an invalid identifier with the shared message", () => {
    const r = CreateSearchRequestSchema.safeParse({ identifier: "abc" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.path).toEqual(["identifier"]);
  });

  it("limits optional fields", () => {
    expect(
      CreateSearchRequestSchema.safeParse({
        identifier: "NZE161-7012345",
        registration_number: "K".repeat(13),
      }).success,
    ).toBe(false);
  });

  it("trims optional fields before checking length and uses friendly messages", () => {
    const ok = CreateSearchRequestSchema.safeParse({
      identifier: "NZE161-7012345",
      engine_number: `  ${"E".repeat(30)}  `,
    });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.engine_number).toBe("E".repeat(30));

    const bad = CreateSearchRequestSchema.safeParse({
      identifier: "NZE161-7012345",
      engine_number: "E".repeat(31),
      registration_number: "K".repeat(13),
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.error.issues.map((i) => i.message)).toEqual([
        "Engine number must be 30 characters or fewer.",
        "Registration number must be 12 characters or fewer.",
      ]);
    }
  });
});

describe("SearchSchema", () => {
  it("parses a running search", () => {
    const r = SearchSchema.safeParse({
      search_id: "srch_1",
      status: "running",
      identifier: "NZE161-7012345",
      steps: [{ key: "validating", label: "Validating vehicle identifier", state: "done" }],
      providers: [
        {
          provider_id: "demo-uk-mot",
          name: "DEMO UK Roadworthiness Records",
          country: "GB",
          state: "unavailable",
          message: "Provider did not respond within 30 s.",
        },
      ],
      candidates: [],
      report_id: null,
      is_demo: true,
    });
    expect(r.success).toBe(true);
  });
});

describe("VerificationResultSchema", () => {
  it("rejects an unknown status", () => {
    expect(
      VerificationResultSchema.safeParse({
        report_id: "ATK-7Q4M-2X9D",
        identifier_masked: "NZE•••••••345",
        make: "Toyota",
        model: "Fielder",
        year: 2013,
        generated_at: "2026-12-04T08:00:00Z",
        status: "expired",
        is_demo: true,
      }).success,
    ).toBe(false);
  });
});

describe("ContactRequestSchema", () => {
  it("trims the message and validates length", () => {
    const ok = ContactRequestSchema.parse({
      name: "Jane",
      email: "jane@example.com",
      topic: "general",
      message: `  ${"a".repeat(20)}  `,
    });
    expect(ok.message).toHaveLength(20);
    expect(
      ContactRequestSchema.safeParse({
        name: "Jane",
        email: "bad",
        topic: "general",
        message: "a".repeat(20),
      }).success,
    ).toBe(false);
  });
});
