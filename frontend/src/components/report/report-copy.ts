/**
 * Wording and label maps shared by the on-screen report and its printable version, so the PDF
 * always says exactly what the screen says. Plain module (no "use client"): server components
 * may import it.
 */
import {
  FileText,
  HelpCircle,
  Info,
  OctagonAlert,
  ScanSearch,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { FullReport, ProviderState } from "@/lib/api/schemas";
import { formatDate } from "@/lib/format";

type Risk = FullReport["risk"];
type Mileage = FullReport["mileage"];
type Accident = FullReport["accidents"][number];
type ServiceGap = FullReport["service"]["gaps"][number];

// Risk

export const LOW_RISK_CAVEAT =
  "Low risk means no concerning records were found in connected sources. It is not a guarantee of condition — have the vehicle physically inspected.";

export const INSUFFICIENT_DATA_NOTE =
  "Insufficient data means connected sources hold too few dated records to assess this vehicle. It is not a clean bill of health: problems may exist that were never recorded. Have the vehicle physically inspected before you pay anything.";

export const DEPOSIT_CHECKLIST_TITLE = "Before you pay a deposit";

/** The caveat shown under a verdict, if its level carries one. */
export function riskCaveat(level: Risk["level"]): string | null {
  if (level === "low") return LOW_RISK_CAVEAT;
  if (level === "insufficient_data") return INSUFFICIENT_DATA_NOTE;
  return null;
}

export const REASON_SEVERITY: Readonly<
  Record<Risk["reasons"][number]["severity"], { label: string; Icon: LucideIcon; tone: string }>
> = {
  critical: { label: "Serious", Icon: OctagonAlert, tone: "text-critical" },
  warning: { label: "Warning", Icon: TriangleAlert, tone: "text-warning" },
  info: { label: "Note", Icon: Info, tone: "text-ink-600" },
};

// Mileage

/** Exact wording from the spec; never reworded. */
export const MILEAGE_DECREASE_SENTENCE =
  "Potential odometer inconsistency detected. A historical reading is higher than a later reading.";

export const MILEAGE_INNOCENT_EXPLANATION =
  "This may have an innocent explanation (e.g. instrument cluster replacement or a recording error). Ask the seller for documentation and check the odometer.";

export const ANOMALY_TITLES: Readonly<Record<Mileage["anomalies"][number]["type"], string>> = {
  decrease: MILEAGE_DECREASE_SENTENCE,
  implausible_rate: "Unusual change in mileage between readings.",
  unit_ambiguity: "The unit of a reading (km or miles) is unclear.",
};

/** Strips the headline from an anomaly explanation when the API repeats it, so it is read once. */
export function anomalyDetail(explanation: string, title: string): string {
  return explanation.startsWith(title) ? explanation.slice(title.length).trim() : explanation;
}

const CONFIDENCE_LABELS: Readonly<Record<Mileage["confidence"], string>> = {
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "None",
};

export function mileageConfidenceText(
  mileage: Pick<Mileage, "confidence" | "confidence_reason">,
): string {
  return `Mileage confidence: ${CONFIDENCE_LABELS[mileage.confidence]} — ${mileage.confidence_reason}`;
}

export const CONFIDENCE_HELP =
  "Confidence reflects how many readings exist, how many independent sources they come from, and whether their units are clear. It describes the records, not the vehicle's condition.";

export const MILEAGE_CHART_CAPTION =
  "Odometer readings in kilometres; readings in miles are converted. Every value is in the table below.";

export const ANOMALY_READING_LABEL = "Part of inconsistency";

// Accidents

export const ACCIDENT_SEVERITY: Readonly<
  Record<Accident["severity"], { label: string; Icon: LucideIcon; tone: string }>
> = {
  severe: { label: "Severe", Icon: OctagonAlert, tone: "bg-critical-bg text-critical" },
  moderate: { label: "Moderate", Icon: TriangleAlert, tone: "bg-warning-bg text-warning" },
  minor: { label: "Minor", Icon: Info, tone: "bg-neutral-bg text-neutral" },
  unknown: { label: "Severity not recorded", Icon: HelpCircle, tone: "bg-neutral-bg text-neutral" },
};

export const EVIDENCE_KIND: Readonly<
  Record<Accident["evidence_kind"], { label: string; Icon: LucideIcon }>
> = {
  recorded: { label: "Recorded accident evidence", Icon: FileText },
  physical_inspection: { label: "Physical inspection finding", Icon: ScanSearch },
};

export const yesNo = (value: boolean | null) =>
  value === null ? "Not recorded" : value ? "Yes" : "No";

export const NO_ACCIDENTS_TITLE = "No accident records found in connected sources";

// Ownership

/** Exact wording; shown whenever ownership detail is withheld. */
export const OWNERSHIP_PRIVACY_NOTE =
  "Previous owners' personal details are not shown. Kenyan data protection law requires a lawful basis to disclose them.";

export const OWNERSHIP_NOT_SHARED_TITLE = "Ownership records were not shared";

export const OWNERSHIP_NOT_SHARED_BODY =
  "The source that holds ownership records did not authorise sharing them for this report. This says nothing about how many owners the vehicle has had.";

export const ownershipChangeText = (count: number) =>
  `${count} ${count === 1 ? "recorded ownership change" : "recorded ownership changes"}`;

// Service

/** Exact wording: a gap is an absence of records, never an absence of service. */
export function serviceGapText(gap: ServiceGap): string {
  return `No service records found for ${gap.months} months (${formatDate(gap.from)} – ${formatDate(gap.to)}). This does not mean the vehicle was not serviced.`;
}

// Sources

/** Final states a source can be in once a report exists, with what each means for the reader. */
export const SOURCE_STATE_MEANINGS: readonly { state: ProviderState; meaning: string }[] = [
  { state: "completed", meaning: "Checked, and its records for this vehicle are included." },
  { state: "no_records", meaning: "Checked, and it held no records for this vehicle." },
  { state: "unavailable", meaning: "Could not be reached when this report was generated." },
  { state: "timed_out", meaning: "Did not answer in time when this report was generated." },
  { state: "not_applicable", meaning: "Does not hold records for vehicles like this one." },
];

export const UNCHECKED_SOURCE_NOTE =
  "Records this source may hold are not included in this report.";

/** A count the source did not share: unknown, which is not the same as zero. */
export const NOT_AVAILABLE = "Not available";

export const SUMMARY_COUNTS_NOTE =
  "Counts cover records found in connected sources. Missing records do not prove that an event never occurred.";
