// @vitest-environment node
import { describe, expect, it } from "vitest";
import { VehicleReportSchema } from "@/lib/api/schemas";
import { PREVIEW_PRICE } from "@/lib/pricing";
import { projectReport, toFull, toPreview } from "./project";
import { SAMPLE_REPORT_ID, getReportFixture } from "./scenarios";

const high = getReportFixture("ATK-7Q4M-2X9D")!;
const GATED = [
  "risk",
  "countries",
  "journey",
  "mileage",
  "accidents",
  "ownership",
  "service",
  "import_export",
  "limitations",
] as const;

describe("toPreview", () => {
  it("nulls every gated section but keeps identity, counts and sources", () => {
    const preview = toPreview(high, PREVIEW_PRICE);
    expect(VehicleReportSchema.parse(preview)).toEqual(preview);
    expect(preview.access).toBe("preview");
    expect(preview.mileage).toBeNull();
    for (const key of GATED) expect(preview[key]).toBeNull();
    expect(preview.summary.mileage_observations).toBe(5);
    expect(preview.vehicle).toEqual(high.vehicle);
    expect(preview.sources).toEqual(high.sources);
    expect(preview.price).toEqual(PREVIEW_PRICE);
    expect(preview.is_demo).toBe(true);
  });

  it("does not leak gated data into the serialized response", () => {
    const body = JSON.stringify(toPreview(high, PREVIEW_PRICE));
    expect(body).not.toContain("structural");
    expect(body).not.toContain(high.mileage.readings[0]!.id);
  });
});

describe("projectReport", () => {
  it("serves sellable reports as previews until unlocked", () => {
    expect(projectReport(high, new Set()).access).toBe("preview");
    const full = projectReport(high, new Set([high.report_id]));
    expect(full).toEqual(toFull(high, PREVIEW_PRICE));
    expect(full.access).toBe("full");
  });

  it("always serves the sample and insufficient-data reports in full without a price", () => {
    for (const id of [SAMPLE_REPORT_ID, "ATK-2BCX-7M5J", "ATK-6HJR-3P7W"]) {
      const r = projectReport(getReportFixture(id)!, new Set());
      expect(r.access).toBe("full");
      expect(r.price).toBeNull();
    }
  });
});
