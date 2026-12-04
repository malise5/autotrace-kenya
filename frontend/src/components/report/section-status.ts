import type { FullReport, SectionKey } from "@/lib/api/schemas";

export type SectionStatus = "critical" | "warning" | "ok" | "empty";

/** Display titles for every report section, in spec order. */
export const SECTION_TITLES: Readonly<Record<SectionKey, string>> = {
  overview: "Overview",
  risk: "Risk assessment",
  countries: "Countries",
  mileage: "Mileage",
  accidents: "Accidents",
  ownership: "Ownership",
  service: "Service history",
  import_export: "Import & export",
  sources: "Data sources",
};

/** One-line description under each section heading, on screen and in print. */
export const SECTION_DESCRIPTIONS: Readonly<Record<SectionKey, string>> = {
  overview: "Vehicle identity and specification.",
  risk: "Verdict, the findings behind it and what to check in person.",
  countries: "Countries where records about this vehicle exist, and evidenced moves between them.",
  mileage: "Odometer readings from connected sources, checked for inconsistencies.",
  accidents: "Accident and damage records from connected sources, newest first.",
  ownership: "Registration and ownership-change events, without previous owners' personal details.",
  service: "Maintenance records from workshops in connected sources, oldest first.",
  import_export: "Auction, export, shipping, inspection and registration events, oldest first.",
  sources:
    "Every source checked for this report, what it returned, and what the report cannot tell you.",
};

const RISK_STATUS: Record<FullReport["risk"]["level"], SectionStatus> = {
  high: "critical",
  medium: "warning",
  low: "ok",
  insufficient_data: "empty",
};

function hasRecords(report: FullReport, key: Exclude<SectionKey, "risk">): boolean {
  switch (key) {
    case "overview":
      return true;
    case "countries":
      return report.countries.length > 0;
    case "mileage":
      return report.mileage.readings.length > 0;
    case "accidents":
      return report.accidents.length > 0;
    case "ownership":
      return report.ownership.events.length > 0 || (report.ownership.change_count ?? 0) > 0;
    case "service":
      return report.service.records.length > 0;
    case "import_export":
      return report.import_export.length > 0;
    case "sources":
      return report.sources.length > 0;
  }
}

/**
 * Status dot for a section: the most severe risk reason pointing at it, otherwise `ok` when the
 * section holds records and `empty` when it does not. Info reasons never colour a section.
 * The risk section mirrors the overall verdict.
 */
export function sectionStatus(report: FullReport, key: SectionKey): SectionStatus {
  if (key === "risk") return RISK_STATUS[report.risk.level];
  const severities = new Set(
    report.risk.reasons.filter((r) => r.section === key).map((r) => r.severity),
  );
  if (severities.has("critical")) return "critical";
  if (severities.has("warning")) return "warning";
  return hasRecords(report, key) ? "ok" : "empty";
}

/** Screen-reader wording for a status dot; the risk section describes the verdict instead of records. */
export function sectionStatusLabel(key: SectionKey, status: SectionStatus): string {
  if (key === "risk" && status === "empty") return "Insufficient data";
  switch (status) {
    case "critical":
      return "Serious findings";
    case "warning":
      return "Needs attention";
    case "ok":
      return "No issues flagged";
    case "empty":
      return "No records found";
  }
}
