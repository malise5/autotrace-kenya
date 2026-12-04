import { CarFront, Gauge, Globe2, ShieldCheck, Users, Wrench, type LucideIcon } from "lucide-react";
import type { VehicleReport } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { NOT_AVAILABLE, SUMMARY_COUNTS_NOTE } from "./report-copy";

type Summary = VehicleReport["summary"];

export interface VehicleSummaryCardsProps {
  summary: Summary;
  className?: string;
}

export const SUMMARY_CARDS: readonly { key: keyof Summary; label: string; Icon: LucideIcon }[] = [
  { key: "mileage_observations", label: "Mileage readings", Icon: Gauge },
  { key: "accidents", label: "Accident records", Icon: CarFront },
  { key: "ownership_changes", label: "Ownership changes", Icon: Users },
  { key: "service_records", label: "Service records", Icon: Wrench },
  { key: "countries_with_records", label: "Countries with records", Icon: Globe2 },
  { key: "verified_events", label: "Verified records", Icon: ShieldCheck },
];

/**
 * A count to show as a number, or the words to show instead: a `null` count means the source did
 * not share it, and zero reads as "None found", never as a bold 0.
 */
export function summaryValue(
  summary: Summary,
  key: keyof Summary,
): number | typeof NOT_AVAILABLE | "None found" {
  const value = summary[key];
  if (value === null) return NOT_AVAILABLE;
  return value === 0 ? "None found" : value;
}

export function VehicleSummaryCards({ summary, className }: VehicleSummaryCardsProps) {
  return (
    <section aria-labelledby="summary-heading" className={cn("flex flex-col gap-3", className)}>
      <h2 id="summary-heading" className="text-base font-semibold text-navy-900">
        Records at a glance
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {SUMMARY_CARDS.map(({ key, label, Icon }) => {
          const value = summaryValue(summary, key);
          return (
            <li
              key={key}
              className="relative flex min-h-24 flex-col justify-start gap-1 rounded-xl border border-border bg-surface p-4 shadow-card"
            >
              <Icon aria-hidden="true" className="absolute top-4 right-4 size-5 text-ink-400" />
              {typeof value === "string" ? (
                // Absence is not a fact about the vehicle, so it never gets a bold number.
                <span className="pr-6 text-base leading-8 font-medium text-ink-600">{value}</span>
              ) : (
                <span className="tabular text-[28px] leading-8 font-semibold text-navy-900">
                  {value}
                </span>
              )}
              <span className="text-sm leading-5 text-ink-600">{label}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-ink-600">{SUMMARY_COUNTS_NOTE}</p>
    </section>
  );
}
