"use client";

import { AlertTriangle } from "lucide-react";
import type { ReactNode } from "react";
import { CountryFlag } from "@/components/status/CountryFlag";
import { VerificationBadge } from "@/components/status/VerificationBadge";
import { countryName, formatDate, formatKm, formatMileage } from "@/lib/format";
import { cn } from "@/lib/utils";
import { sortReadings, type MileageReading } from "./mileage-chart-utils";
import { ANOMALY_READING_LABEL } from "./report-copy";
import { SourceButton } from "./SourceButton";

export interface MileageReadingsTableProps {
  readings: readonly MileageReading[];
  /** Readings that take part in a mileage anomaly. */
  anomalyReadingIds: ReadonlySet<string>;
  className?: string;
}

const COLUMNS = [
  "Date",
  "Reading (original)",
  "Kilometres",
  "Country",
  "Source",
  "Status",
] as const;

/**
 * Field label inside a stacked card below `md`, where the header row is hidden; on wider screens
 * the column header names the cell instead.
 */
function CardLabel({ children }: { children: ReactNode }) {
  return <span className="text-xs font-medium text-ink-600 md:hidden">{children}</span>;
}

const CELL = "align-top max-md:flex max-md:flex-col max-md:gap-1 md:px-4 md:py-3";

/**
 * Every mileage reading, oldest first. The table is the accessible source of the chart's data.
 * Below `md` each row becomes a stacked card (date and source on top) with its own field labels; explicit ARIA roles keep
 * row and cell semantics when CSS changes the display of the table elements.
 */
export function MileageReadingsTable({
  readings,
  anomalyReadingIds,
  className,
}: MileageReadingsTableProps) {
  return (
    <div
      className={cn(
        "md:overflow-x-auto md:rounded-xl md:border md:border-border md:bg-surface md:shadow-card",
        className,
      )}
    >
      <table role="table" className="w-full text-sm max-md:block">
        <caption className="sr-only">Mileage readings</caption>
        <thead role="rowgroup" className="max-md:hidden">
          <tr role="row" className="border-b border-border bg-canvas">
            {COLUMNS.map((column) => (
              <th
                key={column}
                role="columnheader"
                scope="col"
                className={cn(
                  "px-4 py-2.5 text-left text-xs font-medium whitespace-nowrap text-ink-600",
                  (column === "Reading (original)" || column === "Kilometres") && "text-right",
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-md:flex max-md:flex-col max-md:gap-3">
          {sortReadings(readings).map((reading) => {
            const anomaly = anomalyReadingIds.has(reading.id);
            const date = formatDate(reading.date);
            return (
              <tr
                key={reading.id}
                role="row"
                data-anomaly={anomaly}
                className={cn(
                  "md:border-b md:border-border md:last:border-b-0",
                  "max-md:grid max-md:grid-cols-2 max-md:gap-x-4 max-md:gap-y-3 max-md:rounded-xl max-md:border max-md:border-border max-md:bg-surface max-md:p-4 max-md:shadow-card",
                  anomaly &&
                    "bg-warning-bg/60 max-md:border-l-4 max-md:border-l-warning max-md:bg-warning-bg/60",
                )}
              >
                {/* The date names the row, so each reading's cells are announced with it. */}
                <th
                  role="rowheader"
                  scope="row"
                  className={cn(
                    CELL,
                    "text-left font-normal max-md:order-1",
                    anomaly && "md:shadow-[inset_4px_0_0_var(--color-warning)]",
                  )}
                >
                  <span className="tabular block font-medium text-ink-900">{date}</span>
                  <span className="block text-xs text-ink-600">{reading.context}</span>
                </th>
                <td role="cell" className={cn(CELL, "max-md:order-3 md:text-right")}>
                  <CardLabel>Reading (original)</CardLabel>
                  <span className="tabular block whitespace-nowrap text-ink-900">
                    {formatMileage(reading.value, reading.unit)}
                  </span>
                </td>
                <td role="cell" className={cn(CELL, "max-md:order-4 md:text-right")}>
                  <CardLabel>Kilometres</CardLabel>
                  <span className="tabular block font-semibold whitespace-nowrap text-ink-900">
                    {formatKm(reading.value_km)}
                  </span>
                  {anomaly && (
                    <span className="flex items-center gap-1 text-xs font-medium whitespace-nowrap text-warning md:mt-1 md:justify-end">
                      <AlertTriangle aria-hidden="true" className="size-3.5" />
                      {ANOMALY_READING_LABEL}
                    </span>
                  )}
                </td>
                <td role="cell" className={cn(CELL, "max-md:order-5")}>
                  <CardLabel>Country</CardLabel>
                  <span className="flex items-center gap-2 whitespace-nowrap text-ink-900">
                    <span aria-hidden="true" className="contents">
                      <CountryFlag code={reading.country} />
                    </span>
                    {countryName(reading.country)}
                  </span>
                </td>
                <td role="cell" className={cn(CELL, "max-md:order-2 max-md:items-end")}>
                  <SourceButton
                    source={reading.source}
                    context={`the ${date} mileage reading`}
                    className="w-fit"
                  />
                </td>
                <td
                  role="cell"
                  className={cn(CELL, "max-md:order-6 max-md:items-end max-md:justify-end")}
                >
                  <VerificationBadge status={reading.source.verification_status} size="sm" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
