import type { FullReport, PreviewReport, Price, VehicleReport } from "@/lib/api/schemas";
import { PREVIEW_PRICE } from "@/lib/pricing";
import { isSellable } from "./scenarios";

/**
 * Free preview (spec 7.3a): identity, counts and sources only.
 * Gated sections are rebuilt as `null` rather than copied, so hidden data never leaves the server.
 */
export function toPreview(report: FullReport, price: Price): PreviewReport {
  return {
    report_id: report.report_id,
    generated_at: report.generated_at,
    is_demo: report.is_demo,
    vehicle: report.vehicle,
    summary: report.summary,
    sources: report.sources,
    access: "preview",
    price,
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
}

export function toFull(report: FullReport, price: Price | null): FullReport {
  return { ...report, access: "full", price };
}

/** Access for a stored report given the IDs this browser has unlocked. */
export function projectReport(report: FullReport, unlocked: ReadonlySet<string>): VehicleReport {
  if (!isSellable(report)) return toFull(report, null);
  return unlocked.has(report.report_id)
    ? toFull(report, PREVIEW_PRICE)
    : toPreview(report, PREVIEW_PRICE);
}
