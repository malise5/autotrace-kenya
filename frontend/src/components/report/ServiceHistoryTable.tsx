"use client";

import { CalendarOff } from "lucide-react";
import type { ReactNode } from "react";
import { CountryFlag } from "@/components/status/CountryFlag";
import { NoDataState } from "@/components/status/NoDataState";
import { VerificationBadge } from "@/components/status/VerificationBadge";
import type { FullReport } from "@/lib/api/schemas";
import { countryName, formatDate, formatKm } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EvidenceThumbnails } from "./EvidenceThumbnails";
import { serviceGapText } from "./report-copy";
import { serviceRows } from "./report-utils";
import { SourceButton } from "./SourceButton";

type Service = FullReport["service"];
type ServiceRecord = Service["records"][number];
type ServiceGap = Service["gaps"][number];

const COLUMNS = [
  "Date",
  "Mileage",
  "Provider",
  "Country",
  "Category",
  "Parts replaced",
  "Documents",
  "Source",
] as const;

/** Field label inside a stacked card below `xl`; on wider screens the column header names the cell. */
function CardLabel({ children }: { children: ReactNode }) {
  return <span className="text-xs font-medium text-ink-600 xl:hidden">{children}</span>;
}

const CELL =
  "align-top max-xl:flex max-xl:min-w-0 max-xl:flex-col max-xl:gap-1 xl:px-3 xl:py-3 xl:first:pl-4 xl:last:pr-4";
const MUTED = "text-ink-600";

/** Names a record for its Source button and documents; unique even for records on the same day. */
const recordContext = (record: ServiceRecord, date: string) =>
  `the ${date} ${record.category.toLowerCase()} record from ${record.provider_name}`;

function RecordRow({ record }: { record: ServiceRecord }) {
  const date = formatDate(record.date);
  const context = recordContext(record, date);
  const status = record.source.verification_status;
  return (
    <tr
      role="row"
      className={cn(
        "xl:border-b xl:border-border xl:last:border-b-0",
        "max-xl:grid max-xl:grid-cols-2 max-xl:gap-x-4 max-xl:gap-y-3 max-xl:rounded-xl max-xl:border max-xl:border-border max-xl:bg-surface max-xl:p-4 max-xl:shadow-card",
      )}
    >
      <td role="cell" className={cn(CELL, "max-xl:order-1")}>
        <span className="tabular block font-medium whitespace-nowrap text-ink-900">{date}</span>
      </td>
      <td role="cell" className={cn(CELL, "max-xl:order-4")}>
        <CardLabel>Mileage</CardLabel>
        {record.mileage_km === null ? (
          <span className={MUTED}>Not recorded</span>
        ) : (
          <span className="tabular whitespace-nowrap text-ink-900">
            {formatKm(record.mileage_km)}
          </span>
        )}
      </td>
      <td role="cell" className={cn(CELL, "max-xl:order-5 xl:min-w-36")}>
        <CardLabel>Provider</CardLabel>
        <span className="break-words text-ink-900">{record.provider_name}</span>
      </td>
      <td role="cell" className={cn(CELL, "max-xl:order-6")}>
        <CardLabel>Country</CardLabel>
        <span className="flex items-start gap-2 text-ink-900">
          <span aria-hidden="true" className="contents">
            <CountryFlag code={record.country} className="mt-0.5" />
          </span>
          {countryName(record.country)}
        </span>
      </td>
      <td role="cell" className={cn(CELL, "max-xl:order-3 max-xl:col-span-2")}>
        <CardLabel>Category</CardLabel>
        <span className="font-medium text-ink-900 xl:font-normal">{record.category}</span>
      </td>
      <td role="cell" className={cn(CELL, "max-xl:order-7 max-xl:col-span-2")}>
        <CardLabel>Parts replaced</CardLabel>
        {record.parts_replaced.length === 0 ? (
          <span className={MUTED}>None recorded</span>
        ) : (
          <span className="text-ink-900">{record.parts_replaced.join(", ")}</span>
        )}
      </td>
      <td
        role="cell"
        className={cn(
          CELL,
          "max-xl:order-8 max-xl:col-span-2",
          record.documents.length === 0 && "max-xl:hidden",
        )}
      >
        <CardLabel>Documents</CardLabel>
        {record.documents.length === 0 ? (
          <span className={MUTED}>
            <span aria-hidden="true">—</span>
            <span className="sr-only">None</span>
          </span>
        ) : (
          <EvidenceThumbnails
            source={record.source}
            documents={record.documents}
            context={context}
          />
        )}
      </td>
      <td role="cell" className={cn(CELL, "max-xl:order-2 max-xl:items-end")}>
        <span className="flex flex-col gap-1.5 max-xl:items-end">
          <SourceButton
            source={record.source}
            documents={record.documents}
            context={context}
            className="w-fit"
          />
          <VerificationBadge status={status} size="sm" />
          {status === "unverified" && (
            <span className="max-w-40 text-xs text-balance text-ink-600 max-xl:text-right">
              Not yet verified with its source
            </span>
          )}
        </span>
      </td>
    </tr>
  );
}

function GapRow({ gap }: { gap: ServiceGap }) {
  return (
    <tr
      role="row"
      data-gap="true"
      className="max-xl:block xl:border-b xl:border-border xl:last:border-b-0"
    >
      <td role="cell" colSpan={COLUMNS.length} className="max-xl:block xl:px-4 xl:py-3">
        <p className="flex items-start gap-2.5 rounded-lg border border-dashed border-ink-400 bg-canvas px-4 py-3 text-sm text-ink-600">
          <CalendarOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-400" />
          <span>{serviceGapText(gap)}</span>
        </p>
      </td>
    </tr>
  );
}

export interface ServiceHistoryTableProps {
  service: Service;
  /** Sources that could not be checked, named in the empty state. */
  unavailableProviders?: string[];
  className?: string;
}

/**
 * Every service record, oldest first (matching the mileage table), with periods without records
 * shown in place. Below `xl` each row becomes a stacked card; explicit ARIA roles keep the table
 * semantics when CSS changes the display of the table elements.
 */
export function ServiceHistoryTable({
  service,
  unavailableProviders,
  className,
}: ServiceHistoryTableProps) {
  if (service.records.length === 0)
    return <NoDataState unavailableProviders={unavailableProviders} />;
  return (
    <div
      className={cn(
        "xl:overflow-x-auto xl:rounded-xl xl:border xl:border-border xl:bg-surface xl:shadow-card",
        className,
      )}
    >
      <table role="table" aria-label="Service records" className="w-full text-sm max-xl:block">
        <thead role="rowgroup" className="max-xl:hidden">
          <tr role="row" className="border-b border-border bg-canvas">
            {COLUMNS.map((column) => (
              <th
                key={column}
                role="columnheader"
                scope="col"
                className="px-3 py-2.5 text-left text-xs font-medium whitespace-nowrap text-ink-600 first:pl-4 last:pr-4"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-xl:flex max-xl:flex-col max-xl:gap-3">
          {serviceRows(service).map((row) =>
            row.kind === "record" ? (
              <RecordRow key={row.record.id} record={row.record} />
            ) : (
              <GapRow key={`gap-${row.gap.from}-${row.gap.to}`} gap={row.gap} />
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}
