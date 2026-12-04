"use client";

import { FlaskConical } from "lucide-react";
import Image from "next/image";
import { CountryFlag } from "@/components/status/CountryFlag";
import type { VehicleReport } from "@/lib/api/schemas";
import { formatDateTime } from "@/lib/format";
import { CopyButton } from "./CopyButton";
import { sectionHeadingId } from "./ReportSection";
import { SourceButton } from "./SourceButton";
import { vehicleIdentifiers, vehicleSpecs, vehicleTitle } from "./report-utils";
import { VehicleSilhouette } from "./VehicleSilhouette";

type Vehicle = VehicleReport["vehicle"];

export interface VehicleOverviewCardProps {
  vehicle: Vehicle;
  reportId: string;
  generatedAt: string;
  isDemo: boolean;
}

export function VehicleOverviewCard({
  vehicle,
  reportId,
  generatedAt,
  isDemo,
}: VehicleOverviewCardProps) {
  const title = vehicleTitle(vehicle);
  const chips = vehicleSpecs(vehicle);

  return (
    <div className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-surface p-5 shadow-card md:grid-cols-[minmax(0,1fr)_auto] lg:p-6">
      <div className="flex items-start gap-4 sm:gap-5">
        <div className="w-20 shrink-0 rounded-lg border border-border bg-canvas px-2 pt-3 pb-1.5 min-[360px]:w-24 sm:w-36">
          {vehicle.photo ? (
            <div className="flex flex-col items-center gap-1.5">
              <Image
                src={vehicle.photo.url}
                alt={`Photo of ${title}`}
                width={144}
                height={96}
                unoptimized
                className="h-auto w-full rounded-md object-cover"
              />
              <SourceButton source={vehicle.photo.source} />
            </div>
          ) : (
            <VehicleSilhouette />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {isDemo && (
            <p className="flex w-fit items-start gap-1 rounded-md bg-demo-bg px-2 py-0.5 text-xs font-medium text-demo">
              <FlaskConical aria-hidden="true" className="mt-px size-3.5 shrink-0" />
              Fictional demo vehicle
            </p>
          )}
          <h1
            id={sectionHeadingId("overview")}
            tabIndex={-1}
            className="text-[22px] leading-tight font-semibold text-navy-900 focus:outline-none sm:text-[28px]"
          >
            {title}
          </h1>
        </div>
      </div>

      <dl className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-10 md:col-span-2">
        {vehicleIdentifiers(vehicle).map((id) => (
          <div key={id.label} className="flex flex-col gap-0.5">
            <dt className="text-xs font-medium tracking-wide text-ink-600 uppercase">{id.label}</dt>
            <dd className="-my-1 flex min-w-0 items-center gap-1">
              <span className="min-w-0 font-mono text-base font-medium break-all text-ink-900">
                {id.value}
              </span>
              <CopyButton
                value={id.value}
                label={`Copy ${id.label === "VIN" ? "VIN" : id.label.toLowerCase()}`}
              />
            </dd>
          </div>
        ))}
      </dl>

      {chips.length > 0 && (
        <ul aria-label="Specification" className="flex flex-wrap gap-2 md:col-span-2">
          {chips.map((chip) => (
            <li
              key={chip.label}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 text-sm text-ink-900"
            >
              {chip.country && <CountryFlag code={chip.country} className="h-3 w-[18px]" />}
              <span className="sr-only">{chip.label}: </span>
              <span>{chip.value}</span>
            </li>
          ))}
        </ul>
      )}

      <dl className="order-last grid grid-cols-1 gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2 md:order-none md:col-start-2 md:row-start-1 md:grid-cols-1 md:gap-2 md:border-t-0 md:pt-0 md:text-right">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs font-medium tracking-wide text-ink-600 uppercase">Report ID</dt>
          <dd className="font-mono text-ink-900">{reportId}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs font-medium tracking-wide text-ink-600 uppercase">Generated</dt>
          <dd className="tabular text-ink-900">{formatDateTime(generatedAt)}</dd>
        </div>
      </dl>
    </div>
  );
}
