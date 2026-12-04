"use client";

import { AlertTriangle } from "lucide-react";
import { useId } from "react";
import { CountryFlag } from "@/components/status/CountryFlag";
import { countryName, formatDate, formatKm, formatMileage } from "@/lib/format";
import { cn } from "@/lib/utils";
import { sortReadings, type MileageAnomaly, type MileageReading } from "./mileage-chart-utils";
import { ANOMALY_TITLES, anomalyDetail, MILEAGE_INNOCENT_EXPLANATION } from "./report-copy";
import { SourceButton } from "./SourceButton";

export interface MileageAnomalyCardProps {
  anomaly: MileageAnomaly;
  readings: readonly MileageReading[];
  className?: string;
}

function ReadingBox({ reading, label }: { reading: MileageReading; label: string }) {
  const date = formatDate(reading.date);
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-4">
      <span className="text-xs font-medium tracking-wide text-ink-600 uppercase">{label}</span>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="tabular text-[22px] leading-7 font-semibold text-ink-900">
          {formatKm(reading.value_km)}
        </span>
        {reading.unit !== "km" && (
          <span className="tabular text-sm text-ink-600">
            recorded as {formatMileage(reading.value, reading.unit)}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 text-sm">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="tabular font-medium text-ink-900">{date}</span>
          <span aria-hidden="true" className="text-ink-400">
            ·
          </span>
          <span className="flex items-center gap-1.5 text-ink-600">
            <span aria-hidden="true" className="contents">
              <CountryFlag code={reading.country} className="h-3 w-4.5" />
            </span>
            {countryName(reading.country)}
          </span>
        </p>
        <p className="text-ink-900">{reading.source.organization}</p>
        <p className="text-ink-600">{reading.context}</p>
      </div>
      <SourceButton
        source={reading.source}
        context={`the ${date} mileage reading`}
        className="mt-auto w-fit"
      />
    </div>
  );
}

function readingLabel(index: number, count: number): string {
  if (count > 1 && index === 0) return "Earlier reading";
  if (count > 1 && index === count - 1) return "Later reading";
  return "Reading";
}

/**
 * One mileage inconsistency: what was found, the readings involved with their sources, and the
 * reminder that it may be innocent. Describes records; never accuses anyone.
 */
export function MileageAnomalyCard({ anomaly, readings, className }: MileageAnomalyCardProps) {
  const titleId = useId();
  const title = ANOMALY_TITLES[anomaly.type];
  const involved = sortReadings(readings.filter((r) => anomaly.reading_ids.includes(r.id)));
  const body = anomalyDetail(anomaly.explanation, title);

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "flex flex-col gap-4 rounded-xl border border-warning/30 bg-warning-bg p-5 lg:p-6",
        className,
      )}
    >
      <div className="flex gap-3">
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id={titleId} className="text-base font-semibold text-ink-900">
            {title}
          </h3>
          {body && <p className="text-sm text-ink-900">{body}</p>}
        </div>
      </div>
      {involved.length > 0 && (
        <div className={cn("grid gap-3", involved.length > 1 && "sm:grid-cols-2")}>
          {involved.map((reading, index) => (
            <ReadingBox
              key={reading.id}
              reading={reading}
              label={readingLabel(index, involved.length)}
            />
          ))}
        </div>
      )}
      <p className="text-sm text-ink-600">{MILEAGE_INNOCENT_EXPLANATION}</p>
    </article>
  );
}
