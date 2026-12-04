import { FlaskConical, Square } from "lucide-react";
import { DEMO_BANNER_TEXT } from "@/components/layout/DemoBanner";
import { LogoMark } from "@/components/layout/Logo";
import { CountryFlag } from "@/components/status/CountryFlag";
import { VehicleRiskBadge } from "@/components/status/VehicleRiskBadge";
import type { FullReport } from "@/lib/api/schemas";
import { formatDateTime } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { PrintCard, PrintSection, PrintSubheading } from "./print-parts";
import {
  PrintAccidents,
  PrintCountries,
  PrintImportExport,
  PrintMileage,
  PrintOwnership,
  PrintService,
  PrintSources,
} from "./print-sections";
import {
  DEPOSIT_CHECKLIST_TITLE,
  REASON_SEVERITY,
  riskCaveat,
  SUMMARY_COUNTS_NOTE,
} from "./report-copy";
import { ReportQrCode, verificationUrl } from "./ReportQrCode";
import {
  unavailableProviderNames,
  vehicleIdentifiers,
  vehicleSpecs,
  vehicleTitle,
} from "./report-utils";
import { SECTION_TITLES, sectionStatus } from "./section-status";
import { SUMMARY_CARDS, summaryValue } from "./VehicleSummaryCards";

export const PRINT_DISCLAIMER =
  "AutoTrace reports summarise records held by connected sources when the report was generated. A report is not a physical inspection, a valuation or a guarantee of the vehicle's condition, and missing records do not prove that an event never occurred. Have the vehicle inspected by an independent mechanic before you pay.";

const DEMO_NOT_REAL = "It does not describe any real vehicle and must not be used to assess one.";

export const PRINT_DEMO_DISCLAIMER = `This demo report was built from fictional records. ${DEMO_NOT_REAL}`;

type Risk = FullReport["risk"];

function PrintHeader({ report }: { report: FullReport }) {
  return (
    <header className="flex flex-col gap-4 border-b-2 border-navy-900 pb-4 @xl:flex-row @xl:items-start @xl:justify-between @xl:gap-6">
      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-base font-semibold tracking-tight text-navy-900">
          <LogoMark className="size-6 text-navy-900" />
          {SITE_NAME}
        </p>
        <h1 className="text-[1.75rem] leading-none font-semibold text-ink-900">
          Vehicle History Report
        </h1>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-sm">
          <dt className="text-ink-600">Report ID</dt>
          <dd className="font-mono font-medium text-ink-900">{report.report_id}</dd>
          <dt className="text-ink-600">Generated</dt>
          <dd className="tabular text-ink-900">{formatDateTime(report.generated_at)}</dd>
        </dl>
      </div>
      <div className="flex flex-col items-start gap-1.5 @xl:items-end">
        <ReportQrCode reportId={report.report_id} />
        <p className="text-xs font-medium text-ink-900 @xl:text-right">
          Scan to check this report is genuine
        </p>
      </div>
    </header>
  );
}

function DemoBand() {
  return (
    <p
      role="note"
      className="print-card flex items-start gap-2 rounded-lg border border-demo/40 bg-demo-bg px-3 py-2 text-sm font-medium text-demo"
    >
      <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        {DEMO_BANNER_TEXT} {DEMO_NOT_REAL}
      </span>
    </p>
  );
}

function PrintOverview({ report }: { report: FullReport }) {
  const { vehicle } = report;
  const specs = vehicleSpecs(vehicle);
  return (
    <PrintSection sectionKey="overview">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-xl font-semibold text-ink-900">{vehicleTitle(vehicle)}</p>
          {report.is_demo && (
            <span className="inline-flex items-center gap-1 rounded-md bg-demo-bg px-2 py-0.5 text-xs font-medium text-demo">
              <FlaskConical aria-hidden="true" className="size-3.5" />
              Fictional demo vehicle
            </span>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 @xl:grid-cols-3">
          {vehicleIdentifiers(vehicle).map((id) => (
            <div key={id.label} className="flex flex-col">
              <dt className="text-xs text-ink-600">{id.label}</dt>
              <dd className="font-mono text-sm font-medium break-all text-ink-900">{id.value}</dd>
            </div>
          ))}
          {specs.map((spec) => (
            <div key={spec.label} className="flex flex-col">
              <dt className="text-xs text-ink-600">{spec.label}</dt>
              <dd className="flex items-center gap-1.5 text-sm text-ink-900">
                {spec.country && (
                  <span aria-hidden="true" className="contents">
                    <CountryFlag code={spec.country} className="h-2.5 w-3.75" />
                  </span>
                )}
                {spec.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </PrintSection>
  );
}

function ReasonList({ reasons, compact = false }: { reasons: Risk["reasons"]; compact?: boolean }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {reasons.map((reason) => {
        const { label, Icon, tone } = REASON_SEVERITY[reason.severity];
        return (
          <li key={reason.code} className={cn("flex gap-2", compact ? "py-1.5" : "py-2")}>
            <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", tone)} />
            <p className={cn("text-ink-900", compact ? "text-xs" : "text-sm")}>
              <span className={cn("font-semibold", tone)}>{label}:</span> {reason.text}{" "}
              <span className="whitespace-nowrap text-ink-600">
                (see {SECTION_TITLES[reason.section]})
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function PrintRisk({ report }: { report: FullReport }) {
  const { risk } = report;
  const findings = risk.reasons.filter((r) => r.severity !== "info");
  const notes = risk.reasons.filter((r) => r.severity === "info");
  const caveat = riskCaveat(risk.level);
  return (
    <PrintSection sectionKey="risk" status={sectionStatus(report, "risk")}>
      <PrintCard className="flex flex-col gap-2">
        <VehicleRiskBadge level={risk.level} size="lg" />
        <p className="text-base font-medium text-ink-900">{risk.headline}</p>
        {findings.length > 0 && <ReasonList reasons={findings} />}
        {caveat && (
          <p className="rounded-md border border-border px-3 py-2 text-sm text-ink-900">{caveat}</p>
        )}
        {notes.length > 0 && (
          <div className="flex flex-col">
            <PrintSubheading>Also noted</PrintSubheading>
            <ReasonList reasons={notes} compact />
          </div>
        )}
        <p className="text-xs text-ink-600">
          Assessed with methodology <span className="font-mono">{risk.methodology_version}</span>{" "}
          from records in connected sources only.
        </p>
      </PrintCard>
      {risk.physical_checks.length > 0 && (
        <PrintCard className="flex flex-col gap-1.5">
          <PrintSubheading>{DEPOSIT_CHECKLIST_TITLE}</PrintSubheading>
          <ul className="flex flex-col gap-1">
            {risk.physical_checks.map(({ code, text }) => (
              <li key={code} className="flex items-start gap-2 text-sm text-ink-900">
                <Square aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-ink-600" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </PrintCard>
      )}
    </PrintSection>
  );
}

function PrintSummary({ report }: { report: FullReport }) {
  return (
    <section aria-labelledby="print-summary-heading" className="print-card flex flex-col gap-2">
      <h2
        id="print-summary-heading"
        className="print-keep-with-next text-sm font-semibold text-ink-900"
      >
        Records at a glance
      </h2>
      <ul className="grid grid-cols-3 rounded-lg border border-border @xl:grid-cols-6 @xl:divide-x @xl:divide-border">
        {SUMMARY_CARDS.map(({ key, label }) => {
          const value = summaryValue(report.summary, key);
          return (
            <li key={key} className="flex flex-col gap-0.5 px-2.5 py-2">
              {typeof value === "string" ? (
                <span className="text-sm leading-6 font-medium text-ink-600">{value}</span>
              ) : (
                <span className="tabular text-xl leading-6 font-semibold text-ink-900">
                  {value}
                </span>
              )}
              <span className="text-xs leading-tight text-ink-600">{label}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-ink-600">{SUMMARY_COUNTS_NOTE}</p>
    </section>
  );
}

function PrintDisclaimer({ report }: { report: FullReport }) {
  return (
    <aside
      aria-label="About this report"
      className="print-card flex flex-col gap-1.5 border-t-2 border-navy-900 pt-3 text-sm text-ink-600"
    >
      <p>{PRINT_DISCLAIMER}</p>
      {report.is_demo && <p className="font-medium text-demo">{PRINT_DEMO_DISCLAIMER}</p>}
      <p>
        Check that this copy is genuine at{" "}
        <span className="font-mono break-all text-ink-900">
          {verificationUrl(report.report_id)}
        </span>
        .
      </p>
    </aside>
  );
}

export interface PrintReportProps {
  report: FullReport;
}

/**
 * The full report as an A4 document: verdict on page one, evidence after it. Says exactly what the
 * on-screen report says, using the same wording and helpers.
 */
export function PrintReport({ report }: PrintReportProps) {
  const unavailableProviders = unavailableProviderNames(report);
  const status = (key: Parameters<typeof sectionStatus>[1]) => sectionStatus(report, key);
  return (
    <article
      aria-label={`Vehicle history report ${report.report_id}`}
      className="print-report @container flex flex-col gap-6 text-ink-900"
    >
      <PrintHeader report={report} />
      {report.is_demo && <DemoBand />}
      <PrintOverview report={report} />
      <PrintRisk report={report} />
      <PrintSummary report={report} />

      <PrintSection sectionKey="countries" status={status("countries")} newPage>
        <PrintCountries report={report} unavailableProviders={unavailableProviders} />
      </PrintSection>
      <PrintSection sectionKey="mileage" status={status("mileage")}>
        <PrintMileage mileage={report.mileage} unavailableProviders={unavailableProviders} />
      </PrintSection>
      <PrintSection sectionKey="accidents" status={status("accidents")}>
        <PrintAccidents accidents={report.accidents} unavailableProviders={unavailableProviders} />
      </PrintSection>
      <PrintSection sectionKey="ownership" status={status("ownership")}>
        <PrintOwnership ownership={report.ownership} unavailableProviders={unavailableProviders} />
      </PrintSection>
      <PrintSection sectionKey="service" status={status("service")}>
        <PrintService service={report.service} unavailableProviders={unavailableProviders} />
      </PrintSection>
      <PrintSection sectionKey="import_export" status={status("import_export")}>
        <PrintImportExport
          events={report.import_export}
          unavailableProviders={unavailableProviders}
        />
      </PrintSection>
      <PrintSection sectionKey="sources" status={status("sources")}>
        <PrintSources report={report} />
      </PrintSection>
      <PrintDisclaimer report={report} />
      {/* Fixed in print, so it repeats on every sheet; last, so it never offsets the flow. */}
      {report.is_demo && (
        <div aria-hidden="true" className="print-watermark">
          DEMO
        </div>
      )}
    </article>
  );
}
