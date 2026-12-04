import { AlertTriangle, FlaskConical } from "lucide-react";
import Link from "next/link";
import { DemoBanner } from "@/components/layout/DemoBanner";
import { sortReadings } from "@/components/report/mileage-chart-utils";
import { MileageSparkline } from "@/components/report/MileageSparkline";
import { ANOMALY_TITLES, REASON_SEVERITY } from "@/components/report/report-copy";
import { vehicleIdentifiers, vehicleSpecs, vehicleTitle } from "@/components/report/report-utils";
import { VehicleSilhouette } from "@/components/report/VehicleSilhouette";
import { CountryFlag } from "@/components/status/CountryFlag";
import { VehicleRiskBadge } from "@/components/status/VehicleRiskBadge";
import { Button } from "@/components/ui/button";
import type { FullReport } from "@/lib/api/schemas";
import { countryName, formatDate, formatKm } from "@/lib/format";

export const SAMPLE_LABEL = "Sample report — fictional demo vehicle";

function SheetHeading({ children }: { children: string }) {
  return <h4 className="text-sm font-semibold text-ink-600">{children}</h4>;
}

/**
 * A static excerpt of the sample report (overview, verdict, mileage inconsistency). Nothing in it
 * is interactive: it shows what a report looks like and links to the real one.
 */
export function SampleReportPreview({ report }: { report: FullReport }) {
  const { vehicle, risk, mileage } = report;
  const findings = risk.reasons.filter((reason) => reason.severity !== "info");
  const anomaly = mileage.anomalies[0];
  const involved = anomaly
    ? sortReadings(mileage.readings.filter((r) => anomaly.reading_ids.includes(r.id)))
    : [];
  const chassis = vehicleIdentifiers(vehicle)[0];
  const specs = vehicleSpecs(vehicle)
    .filter((spec) => spec.label !== "Country of origin")
    .map((spec) => spec.value);

  return (
    <div className="flex flex-col gap-6">
      <article
        aria-label={SAMPLE_LABEL}
        className="overflow-hidden rounded-xl border border-border bg-surface shadow-card"
      >
        <DemoBanner className="border-b border-demo/15" />

        <header className="flex items-start gap-4 border-b border-border p-5 sm:gap-5 lg:px-8 lg:py-6">
          <div className="hidden w-28 shrink-0 rounded-lg border border-border bg-canvas px-2 pt-3 pb-1.5 sm:block">
            <VehicleSilhouette />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="flex w-fit items-start gap-1 rounded-md bg-demo-bg px-2 py-0.5 text-xs font-medium text-demo">
              <FlaskConical aria-hidden="true" className="mt-px size-3.5 shrink-0" />
              {SAMPLE_LABEL}
            </p>
            <h3 className="text-[22px] leading-tight font-semibold text-navy-900 sm:text-[28px]">
              {vehicleTitle(vehicle)}
            </h3>
            <dl className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
              {chassis && (
                <div className="flex flex-col sm:flex-row sm:gap-2">
                  <dt className="text-ink-600">{chassis.label}</dt>
                  <dd className="font-mono font-medium whitespace-nowrap text-ink-900">
                    {chassis.value}
                  </dd>
                </div>
              )}
              <div className="flex flex-col sm:flex-row sm:gap-2">
                <dt className="text-ink-600">Report</dt>
                <dd className="font-mono font-medium whitespace-nowrap text-ink-900">
                  {report.report_id}
                </dd>
              </div>
            </dl>
            {specs.length > 0 && <p className="text-sm text-ink-600">{specs.join(", ")}</p>}
          </div>
        </header>

        <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section
            aria-label="Risk assessment"
            className="flex flex-col gap-4 border-b border-border p-5 lg:border-r lg:border-b-0 lg:p-8"
          >
            <SheetHeading>Risk assessment</SheetHeading>
            <VehicleRiskBadge level={risk.level} size="lg" />
            <p className="text-base leading-snug font-medium text-ink-900">{risk.headline}</p>
            {findings.length > 0 && (
              <ul
                aria-label="Key findings"
                className="flex flex-col divide-y divide-border border-t border-border"
              >
                {findings.map((reason) => {
                  const { label, Icon, tone } = REASON_SEVERITY[reason.severity];
                  return (
                    <li key={reason.code} className="flex gap-3 py-3 last:pb-0">
                      <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${tone}`} />
                      <p className="text-sm leading-relaxed text-ink-900">
                        <span className={`font-semibold ${tone}`}>{label}</span>
                        <span className="sr-only">:</span> {reason.text}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-label="Mileage" className="flex flex-col gap-4 p-5 lg:p-8">
            <SheetHeading>Mileage</SheetHeading>
            {anomaly && (
              <p className="flex gap-2.5 rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-3 text-sm font-medium text-ink-900">
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
                {ANOMALY_TITLES[anomaly.type]}
              </p>
            )}
            {/* Too small to read on phones; the two readings below carry the finding there. */}
            <div className="hidden sm:block">
              <MileageSparkline readings={mileage.readings} anomalies={mileage.anomalies} />
            </div>
            {involved.length > 1 && (
              <dl className="grid grid-cols-2 gap-3">
                {involved.map((reading, index) => (
                  <div
                    key={reading.id}
                    className="flex min-w-0 flex-col gap-1 rounded-lg border border-border p-3 sm:p-4"
                  >
                    <dt className="text-xs text-ink-600">
                      {index === 0 ? "Earlier reading" : "Later reading"}
                    </dt>
                    <dd className="flex flex-col gap-1">
                      <span className="tabular text-lg font-semibold text-ink-900 sm:text-[22px]">
                        {formatKm(reading.value_km)}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-600 sm:text-sm">
                        <span className="tabular">{formatDate(reading.date)}</span>
                        <span className="flex items-center gap-1">
                          <span aria-hidden="true" className="contents">
                            <CountryFlag code={reading.country} className="h-3 w-4.5" />
                          </span>
                          {countryName(reading.country)}
                        </span>
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>
      </article>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        <Button asChild className="h-12 w-full px-5 text-base sm:w-fit">
          <Link href={`/reports/${report.report_id}`}>Open the full sample report</Link>
        </Button>
        <p className="text-sm text-ink-600">
          Accidents with a damage diagram, ownership, service, import records and every source
          checked.
        </p>
      </div>
    </div>
  );
}
