// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import highJson from "./fixtures/high-risk.json";
import lowJson from "./fixtures/low-risk.json";
import mediumJson from "./fixtures/medium-risk.json";
import insufficientJson from "./fixtures/insufficient.json";
import confirmAJson from "./fixtures/confirm-a.json";
import confirmBJson from "./fixtures/confirm-b.json";
import { VehicleReportSchema, type FullReport, type SourceRef } from "@/lib/api/schemas";
import {
  REPORT_FIXTURES,
  SAMPLE_REPORT_ID,
  EVIDENCE_FILES,
  SCENARIOS,
  evidenceFileFor,
  findEvidenceDocument,
  getReportFixture,
  isSellable,
  scenarioForIdentifier,
} from "./scenarios";

const RAW_FIXTURES = {
  "high-risk": highJson,
  "low-risk": lowJson,
  "medium-risk": mediumJson,
  insufficient: insufficientJson,
  "confirm-a": confirmAJson,
  "confirm-b": confirmBJson,
} as const;

const MI_TO_KM = 1.609344;

type SectionWithRecords = "mileage" | "accidents" | "ownership" | "service" | "import_export";
interface RecordRef {
  section: SectionWithRecords;
  country: string;
  date: string;
  source: SourceRef;
  documentIds: string[] | null;
}

function recordsOf(r: FullReport): RecordRef[] {
  return [
    ...r.mileage.readings.map((x) => ({
      section: "mileage" as const,
      country: x.country,
      date: x.date,
      source: x.source,
      documentIds: null,
    })),
    ...r.accidents.map((x) => ({
      section: "accidents" as const,
      country: x.country,
      date: x.date,
      source: x.source,
      documentIds: x.documents.map((d) => d.id),
    })),
    ...r.ownership.events.map((x) => ({
      section: "ownership" as const,
      country: x.country,
      date: x.date,
      source: x.source,
      documentIds: null,
    })),
    ...r.service.records.map((x) => ({
      section: "service" as const,
      country: x.country,
      date: x.date,
      source: x.source,
      documentIds: x.documents.map((d) => d.id),
    })),
    ...r.import_export.map((x) => ({
      section: "import_export" as const,
      country: x.country,
      date: x.date,
      source: x.source,
      documentIds: x.documents.map((d) => d.id),
    })),
  ];
}

function allSourceRefs(r: FullReport): SourceRef[] {
  return [...recordsOf(r).map((x) => x.source), ...r.journey.map((j) => j.source)];
}

function monthsBetween(from: string, to: string): number {
  const [fy, fm] = from.split("-").map(Number) as [number, number];
  const [ty, tm] = to.split("-").map(Number) as [number, number];
  return (ty - fy) * 12 + (tm - fm);
}

/** Spec section 18: mileage confidence derivation. */
function expectedConfidence(r: FullReport): FullReport["mileage"]["confidence"] {
  const readings = r.mileage.readings;
  if (readings.length === 0) return "none";
  if (readings.length === 1 || r.mileage.anomalies.some((a) => a.type === "unit_ambiguity"))
    return "low";
  const providers = new Set(readings.map((x) => x.source.provider_id));
  if (readings.length <= 3 || providers.size < 2) return "medium";
  return "high";
}

const LEVEL_ORDER = ["low", "medium", "high"] as const;
type ContributionLevel = (typeof LEVEL_ORDER)[number];

interface Contribution {
  level: ContributionLevel;
  sources: SourceRef[];
}

function maxLevel(levels: ContributionLevel[]): ContributionLevel {
  return levels.reduce(
    (max, c) => (LEVEL_ORDER.indexOf(c) > LEVEL_ORDER.indexOf(max) ? c : max),
    "low",
  );
}

/**
 * Spec section 8 (methodology v1), as an independent oracle for the precomputed fixture risk:
 * - insufficient data overrides everything;
 * - a contribution derived only from records that are not `verified` cannot exceed Medium;
 * - a service gap is always informational and never contributes to the level, because missing
 *   records do not prove missing service (controller ruling on the section 8 service-gap row).
 */
function riskAssessment(r: FullReport): FullReport["risk"]["level"] {
  const distinctDated = new Map(
    recordsOf(r).map((x) => [x.source.source_record_id, x.source.record_date]),
  );
  if (new Set(distinctDated.values()).size < 2) return "insufficient_data";

  const factors: Contribution[] = [];
  const readings = r.mileage.readings;
  readings.forEach((later, i) => {
    for (const earlier of readings.slice(0, i)) {
      if (earlier.value_km - later.value_km > 1000)
        factors.push({ level: "high", sources: [earlier.source, later.source] });
    }
  });
  for (const a of r.accidents) {
    if (a.structural_damage === true || a.airbag_deployed === true || a.severity === "severe") {
      factors.push({ level: "high", sources: [a.source] });
    } else if (a.severity === "moderate" || a.severity === "minor") {
      factors.push({ level: "medium", sources: [a.source] });
    }
  }
  const moderate = r.accidents.filter((a) => a.severity === "moderate");
  if (moderate.length >= 2) factors.push({ level: "high", sources: moderate.map((a) => a.source) });
  if (r.mileage.confidence === "low")
    factors.push({ level: "medium", sources: readings.map((x) => x.source) });

  const capped = factors.map((f) =>
    f.sources.length > 0 &&
    f.sources.every((s) => s.verification_status !== "verified") &&
    f.level === "high"
      ? "medium"
      : f.level,
  );
  return maxLevel(capped);
}

describe.each(Object.entries(RAW_FIXTURES))("fixture %s", (_name, raw) => {
  const parsed = VehicleReportSchema.safeParse(raw);

  it("passes VehicleReportSchema as a full, unpriced, demo report", () => {
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    expect(raw.is_demo).toBe(true);
    expect(raw.access).toBe("full");
    expect(raw.price).toBeNull();
  });

  const r = raw as unknown as FullReport;
  const records = recordsOf(r);

  it("uses only DEMO organizations and DEMO service providers", () => {
    for (const s of r.sources) expect(s.organization.startsWith("DEMO ")).toBe(true);
    for (const ref of allSourceRefs(r)) expect(ref.organization.startsWith("DEMO ")).toBe(true);
    for (const s of r.service.records) expect(s.provider_name.startsWith("DEMO ")).toBe(true);
  });

  it("references only existing records from risk reasons, anomalies and journey legs", () => {
    const ids = new Set(records.map((x) => x.source.source_record_id));
    for (const reason of r.risk.reasons) {
      for (const id of reason.source_record_ids)
        expect(ids, `${reason.code} → ${id}`).toContain(id);
    }
    const readingIds = new Set(r.mileage.readings.map((x) => x.id));
    for (const a of r.mileage.anomalies)
      for (const id of a.reading_ids) expect(readingIds).toContain(id);
    for (const leg of r.journey) expect(ids).toContain(leg.source.source_record_id);
  });

  it("keeps one consistent SourceRef per source record, dated like its record", () => {
    const byId = new Map<string, SourceRef>();
    for (const ref of allSourceRefs(r)) {
      const seen = byId.get(ref.source_record_id);
      if (seen) expect(ref).toEqual(seen);
      else byId.set(ref.source_record_id, ref);
    }
    for (const x of records) expect(x.date).toBe(x.source.record_date);
    for (const leg of r.journey) expect(leg.date).toBe(leg.source.record_date);
  });

  it("states evidence_count as the number of distinct documents for each source record", () => {
    const docs = new Map<string, Set<string>>();
    for (const x of records) {
      if (x.documentIds === null) continue;
      const set = docs.get(x.source.source_record_id) ?? new Set<string>();
      x.documentIds.forEach((d) => set.add(d));
      docs.set(x.source.source_record_id, set);
    }
    for (const ref of allSourceRefs(r)) {
      expect(ref.evidence_count, ref.source_record_id).toBe(
        docs.get(ref.source_record_id)?.size ?? 0,
      );
    }
  });

  it("derives summary counts from the record arrays", () => {
    const verified = new Set(
      allSourceRefs(r)
        .filter((s) => s.verification_status === "verified")
        .map((s) => s.source_record_id),
    );
    // An ownership change is a new registered keeper: a transfer or an import registration.
    if (r.ownership.access === "full") {
      expect(r.ownership.change_count).toBe(
        r.ownership.events.filter(
          (e) => e.event === "transfer" || e.event === "import_registration",
        ).length,
      );
    } else {
      expect(r.ownership.events).toEqual([]);
    }
    if (r.ownership.access === "not_authorized") expect(r.ownership.change_count).toBeNull();
    expect(r.summary).toEqual({
      mileage_observations: r.mileage.readings.length,
      accidents: r.accidents.length,
      // Unknown (not shared) stays null in the summary; it never becomes 0.
      ownership_changes: r.ownership.change_count,
      service_records: r.service.records.length,
      countries_with_records: r.countries.length,
      verified_events: verified.size,
    });
  });

  it("summarizes countries from the records they hold", () => {
    const expected = new Map<string, { ids: Set<string>; dates: string[]; types: Set<string> }>();
    for (const x of records) {
      const entry = expected.get(x.country) ?? { ids: new Set(), dates: [], types: new Set() };
      entry.ids.add(x.source.source_record_id);
      entry.dates.push(x.date);
      entry.types.add(x.section);
      expected.set(x.country, entry);
    }
    expect(r.countries.map((c) => c.country).sort()).toEqual([...expected.keys()].sort());
    for (const c of r.countries) {
      const e = expected.get(c.country)!;
      const dates = [...e.dates].sort();
      expect(c.records, c.country).toBe(e.ids.size);
      expect(c.earliest_event).toBe(dates[0]);
      expect(c.latest_event).toBe(dates[dates.length - 1]);
      expect([...c.record_types].sort()).toEqual([...e.types].sort());
    }
  });

  it("lists every contributing provider with consistent states and counts", () => {
    const refs = allSourceRefs(r);
    const providerIds = new Set(r.sources.map((s) => s.provider_id));
    for (const ref of refs) expect(providerIds, ref.provider_id).toContain(ref.provider_id);
    for (const s of r.sources) {
      const mine = refs.filter((ref) => ref.provider_id === s.provider_id);
      expect(s.records_contributed, s.provider_id).toBe(
        new Set(mine.map((m) => m.source_record_id)).size,
      );
      for (const m of mine) expect(m.organization).toBe(s.organization);
      if (s.records_contributed > 0) {
        expect(s.state).toBe("completed");
        expect(s.last_retrieved_at).toBe(
          mine
            .map((m) => m.retrieved_at)
            .sort()
            .at(-1),
        );
      } else {
        expect(s.state).not.toBe("completed");
      }
    }
  });

  it("normalizes mileage units and orders readings by date", () => {
    for (const x of r.mileage.readings) {
      expect(x.value_km).toBe(Math.round(x.unit === "mi" ? x.value * MI_TO_KM : x.value));
    }
    const dates = r.mileage.readings.map((x) => x.date);
    expect(dates).toEqual([...dates].sort());
  });

  it("derives mileage confidence per spec section 18", () => {
    expect(r.mileage.confidence).toBe(expectedConfidence(r));
    expect(r.mileage.confidence_reason.length).toBeGreaterThan(20);
  });

  it("flags one decrease anomaly per reading more than 1,000 km below the highest earlier reading", () => {
    const readings = r.mileage.readings;
    const drops = readings.flatMap((later, i) => {
      const peak = readings
        .slice(0, i)
        .reduce<(typeof readings)[number] | null>(
          (max, x) => (max === null || x.value_km > max.value_km ? x : max),
          null,
        );
      return peak !== null && peak.value_km - later.value_km > 1000 ? [[peak.id, later.id]] : [];
    });
    const decreases = r.mileage.anomalies
      .filter((a) => a.type === "decrease")
      .map((a) => a.reading_ids);
    expect(decreases).toEqual(drops);
  });

  it("lists service gaps longer than 24 months between consecutive service records", () => {
    const dates = r.service.records.map((s) => s.date).sort();
    const gaps = dates.slice(1).flatMap((to, i) => {
      const from = dates[i]!;
      const months = monthsBetween(from, to);
      return months > 24 ? [{ from, to, months }] : [];
    });
    expect(r.service.gaps).toEqual(gaps);
  });

  it("agrees with the spec section 8 risk rules", () => {
    expect(r.risk.level).toBe(riskAssessment(r));
    for (const reason of r.risk.reasons.filter((x) => x.code === "service_gap")) {
      expect(reason.severity).toBe("info");
    }
    expect(r.risk.physical_checks.length).toBeGreaterThanOrEqual(3);
    for (const check of r.risk.physical_checks) expect(check.code).toMatch(/^[a-z]+(_[a-z0-9]+)*$/);
    expect(r.limitations.length).toBeGreaterThanOrEqual(3);
  });

  it("links only evidence files that are generic or depict this vehicle", () => {
    const docs = [...r.accidents, ...r.service.records, ...r.import_export].flatMap(
      (x) => x.documents,
    );
    for (const d of docs) {
      const file = evidenceFileFor(d);
      expect(file, d.id).not.toBeNull();
      expect(d.thumbnail_url).toBe(`/demo-evidence/${file}`);
      expect(findEvidenceDocument(d.id)).toEqual(d);
      const entry = EVIDENCE_FILES[file!]!;
      if (entry.vehicle_id !== null)
        expect(entry.vehicle_id, `${d.id} → ${file}`).toBe(r.vehicle.vehicle_id);
      if (entry.shows_damage) expect(r.accidents.length, `${d.id} → ${file}`).toBeGreaterThan(0);
    }
  });
});

describe("evidence files", () => {
  const referenced = new Set(
    Object.values(REPORT_FIXTURES)
      .flatMap((r) => [...r.accidents, ...r.service.records, ...r.import_export])
      .flatMap((x) => x.documents)
      .map((d) => evidenceFileFor(d)),
  );

  it.each(Object.keys(EVIDENCE_FILES))("%s exists, is DEMO-stamped and is used", (file) => {
    const path = join(process.cwd(), "public", "demo-evidence", file);
    expect(existsSync(path)).toBe(true);
    expect(readFileSync(path, "utf8")).toContain("DEMO DOCUMENT — fictional");
    expect(referenced).toContain(file);
  });

  it("has no uncatalogued files on disk", () => {
    const onDisk = readdirSync(join(process.cwd(), "public", "demo-evidence")).sort();
    expect(onDisk).toEqual(Object.keys(EVIDENCE_FILES).sort());
  });

  it("returns null for documents outside the catalogue", () => {
    const base = { id: "x", kind: "other", title: "x", mime_type: "image/svg+xml" } as const;
    expect(evidenceFileFor({ ...base, thumbnail_url: null })).toBeNull();
    expect(evidenceFileFor({ ...base, thumbnail_url: "/demo-evidence/../secret.svg" })).toBeNull();
    expect(evidenceFileFor({ ...base, thumbnail_url: "https://example.com/a.svg" })).toBeNull();
  });
});

describe("pinned scenario details", () => {
  const high = getReportFixture("ATK-7Q4M-2X9D")!;

  it("high-risk: Fielder readings, decrease anomaly, structural front accident", () => {
    expect(high.vehicle).toMatchObject({
      make: "Toyota",
      model: "Fielder",
      year: 2017,
      chassis_number: "NZE161-7012345",
    });
    expect(high.risk.level).toBe("high");
    expect(high.mileage.readings.map((x) => [x.date, x.value_km, x.country])).toEqual([
      ["2019-06-12", 21400, "JP"],
      ["2021-05-20", 45000, "JP"],
      ["2022-04-18", 68000, "JP"],
      ["2023-01-30", 92000, "JP"],
      ["2024-02-09", 54000, "KE"],
    ]);
    const [r4, r5] = [high.mileage.readings[3]!, high.mileage.readings[4]!];
    expect(high.mileage.anomalies).toEqual([
      expect.objectContaining({ type: "decrease", reading_ids: [r4.id, r5.id] }),
    ]);
    expect(high.accidents).toHaveLength(1);
    expect(high.accidents[0]).toMatchObject({
      date: "2022-09-03",
      country: "JP",
      severity: "severe",
      zones: [
        { zone: "front", severity: "severe" },
        { zone: "left", severity: "moderate" },
      ],
      structural_damage: true,
      airbag_deployed: false,
      evidence_kind: "recorded",
    });
    expect(high.accidents[0]!.documents.map((d) => evidenceFileFor(d))).toEqual([
      "auction-sheet-fielder.svg",
      "damage-front-fielder.svg",
    ]);
    expect(high.journey.map((j) => [j.event, j.from_country, j.to_country, j.date])).toEqual([
      ["export", "JP", "KE", "2023-03-14"],
      ["import", "JP", "KE", "2023-04-27"],
    ]);
    expect(high.ownership).toMatchObject({ access: "counts_only", change_count: 2 });
    expect(high.sources).toContainEqual(
      expect.objectContaining({
        organization: "DEMO UK Roadworthiness Records",
        state: "unavailable",
      }),
    );
    expect(allSourceRefs(high).some((s) => s.verification_status === "unverified")).toBe(true);
    const critical = high.risk.reasons.filter((x) => x.severity === "critical");
    expect(critical.map((x) => x.section).sort()).toEqual(["accidents", "mileage"]);
    for (const reason of critical) expect(reason.source_record_ids.length).toBeGreaterThan(0);
  });

  it("low-risk: Axio with four increasing readings from two providers and full records", () => {
    const low = getReportFixture("ATK-3LWD-8K2P")!;
    expect(low.vehicle).toMatchObject({ make: "Toyota", model: "Axio", year: 2018 });
    expect(low.risk.level).toBe("low");
    expect(low.mileage.readings).toHaveLength(4);
    expect(new Set(low.mileage.readings.map((x) => x.source.provider_id)).size).toBe(2);
    expect(low.mileage.confidence).toBe("high");
    expect(low.service.records).toHaveLength(5);
    expect(low.accidents).toEqual([]);
    const events = low.import_export.map((e) => e.event);
    expect(events).toEqual(
      expect.arrayContaining(["export_certificate", "pre_export_inspection", "kenya_inspection"]),
    );
  });

  it("medium-risk: UK VIN in miles, minor rear accident, 26-month service gap", () => {
    const medium = getReportFixture("ATK-9VHN-4T6R")!;
    expect(medium.vehicle).toMatchObject({
      vin: "ZZZDEM12345678901",
      year: 2016,
      country_of_origin: "GB",
    });
    expect(medium.risk.level).toBe("medium");
    expect(medium.mileage.readings.map((x) => [x.date, x.value, x.unit, x.value_km])).toEqual([
      ["2017-03-01", 9800, "mi", 15772],
      ["2018-03-05", 18900, "mi", 30417],
      ["2019-03-02", 27450, "mi", 44176],
      ["2021-05-11", 38214, "mi", 61499],
    ]);
    expect(medium.accidents).toEqual([
      expect.objectContaining({
        severity: "minor",
        evidence_kind: "physical_inspection",
        zones: [{ zone: "rear", severity: "minor" }],
      }),
    ]);
    expect(medium.service.gaps).toEqual([{ from: "2019-03-02", to: "2021-05-11", months: 26 }]);
    expect(
      medium.journey.map((j) => [
        j.event,
        j.date,
        j.source.source_record_id,
        j.source.verification_status,
      ]),
    ).toEqual([
      ["export", "2021-06-21", "src_9vhn_dereg", "verified"],
      ["import", "2021-08-10", "src_9vhn_arrival", "verified"],
    ]);
  });

  it.each(["ATK-2BCX-7M5J", "ATK-6HJR-3P7W"])(
    "insufficient data %s: exactly one dated record",
    (id) => {
      const r = getReportFixture(id)!;
      expect(r.risk.level).toBe("insufficient_data");
      expect(new Set(recordsOf(r).map((x) => x.source.source_record_id)).size).toBe(1);
      expect(isSellable(r)).toBe(false);
    },
  );
});

describe("scenarios", () => {
  it.each([
    ["NZE161-7012345", "high", "ATK-7Q4M-2X9D"],
    ["ZRE142-1234567", "low", "ATK-3LWD-8K2P"],
    ["ZZZDEM12345678901", "medium", "ATK-9VHN-4T6R"],
    ["KGC10-9999999", "insufficient", "ATK-2BCX-7M5J"],
  ] as const)("%s → %s → %s", (identifier, key, reportId) => {
    expect(scenarioForIdentifier(identifier)).toBe(key);
    expect(SCENARIOS[key].report_id).toBe(reportId);
    const report = getReportFixture(reportId)!;
    expect(report.vehicle.vin ?? report.vehicle.chassis_number).toBe(identifier);
  });

  it("GRX130-6000001 needs confirmation between two vehicles", () => {
    expect(scenarioForIdentifier("GRX130-6000001")).toBe("confirm");
    const options = SCENARIOS.confirm.candidates;
    expect(options.map((o) => [o.candidate.vehicle_id, o.report_id])).toEqual([
      ["veh_grx130_a", "ATK-5FZQ-1N8S"],
      ["veh_grx130_b", "ATK-6HJR-3P7W"],
    ]);
    for (const o of options) {
      const report = getReportFixture(o.report_id)!;
      expect(report.vehicle.vehicle_id).toBe(o.candidate.vehicle_id);
      expect(report.vehicle.chassis_number).toBe("GRX130-6000001");
      expect(o.candidate).toMatchObject({
        make: report.vehicle.make,
        model: report.vehicle.model,
        year: report.vehicle.year,
      });
      expect(o.candidate.engine_number_masked).toMatch(/•/);
    }
    expect(getReportFixture("ATK-5FZQ-1N8S")!.risk.level).toBe("low");
  });

  it("anything else is no_match", () => {
    expect(scenarioForIdentifier("ABC123-0000001")).toBe("no_match");
    expect(scenarioForIdentifier("JTDBR32E720123456")).toBe("no_match");
  });

  it("the sample report aliases the high-risk fixture and is not sellable", () => {
    const sample = getReportFixture(SAMPLE_REPORT_ID)!;
    expect(sample.report_id).toBe(SAMPLE_REPORT_ID);
    expect({ ...sample, report_id: "ATK-7Q4M-2X9D" }).toEqual(getReportFixture("ATK-7Q4M-2X9D"));
    expect(isSellable(sample)).toBe(false);
    expect(isSellable(getReportFixture("ATK-7Q4M-2X9D")!)).toBe(true);
  });

  it("keys REPORT_FIXTURES by report_id and ignores unknown or prototype keys", () => {
    for (const [id, r] of Object.entries(REPORT_FIXTURES)) expect(r.report_id).toBe(id);
    expect(Object.keys(REPORT_FIXTURES)).toHaveLength(7);
    expect(getReportFixture("NOPE")).toBeNull();
    expect(getReportFixture("constructor")).toBeNull();
    expect(getReportFixture("__proto__")).toBeNull();
    expect(findEvidenceDocument("toString")).toBeNull();
  });
});
