import { AlertCircle, ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Button } from "@/components/ui/button";
import { PrintReport } from "@/components/report/PrintReport";
import { AutoPrint, PrintButton } from "@/components/report/PrintActions";
import {
  REPORT_LOAD_ERROR_TEXT,
  REPORT_LOAD_ERROR_TITLE,
  ReportMessageCard,
  ReportNotFoundMessage,
} from "@/components/report/ReportMessages";
import { printPath } from "@/components/report/ReportDownloadButton";
import { ApiError, apiFetch } from "@/lib/api/client";
import { VehicleReportSchema, type FullReport, type VehicleReport } from "@/lib/api/schemas";
import { SITE_NAME } from "@/lib/site";
import "./print.css";

type Props = {
  params: Promise<{ reportId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { reportId } = await params;
  return {
    // The suffix follows the site name, so this title does not use the root template.
    title: { absolute: `Vehicle report ${reportId} · ${SITE_NAME} (print)` },
    robots: { index: false, follow: false },
  };
}

type Loaded = { kind: "report"; report: VehicleReport } | { kind: "not_found" } | { kind: "error" };

/** Fetches as the visitor: their cookie carries the demo unlock (and, later, their session). */
async function loadReport(reportId: string): Promise<Loaded> {
  const cookie = (await headers()).get("cookie");
  try {
    const report = await apiFetch(`/reports/${encodeURIComponent(reportId)}`, VehicleReportSchema, {
      headers: cookie ? { cookie } : undefined,
      cache: "no-store",
    });
    return { kind: "report", report };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { kind: "not_found" };
    return { kind: "error" };
  }
}

/** Report IDs are `ATK-XXXX-XXXX`; anything else is dropped before it reaches a CSS string. */
const cssSafe = (value: string) => value.replace(/[^A-Za-z0-9-]/g, "");

/**
 * Page furniture that depends on the report: the running footer with page numbers on every sheet
 * and, for demo data, a demo label at the top of every sheet. Uses the `report` named page, so it
 * applies only to this view.
 */
function pageRules(report: FullReport): string {
  const footer = `"${SITE_NAME} · Report ${cssSafe(report.report_id)} · Page " counter(page) " of " counter(pages)`;
  const demo = report.is_demo
    ? `@top-center { content: "DEMO REPORT — fictional records, not valid for any real vehicle"; color: #7c3aed; font: 500 8pt var(--font-plex-sans), sans-serif; }`
    : "";
  return `@page report { @bottom-center { content: ${footer}; color: #475569; font: 8pt var(--font-plex-sans), sans-serif; } ${demo} }`;
}

function Toolbar({ reportId }: { reportId: string }) {
  return (
    <div className="print-toolbar sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* A full page load, not client navigation, so the print styles never follow the reader. */}
        <a
          href={`/reports/${encodeURIComponent(reportId)}`}
          className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to report
        </a>
        <PrintButton />
      </div>
    </div>
  );
}

export default async function PrintPage({ params, searchParams }: Props) {
  const { reportId } = await params;
  const { autoprint } = await searchParams;
  const loaded = await loadReport(reportId);

  if (loaded.kind === "report" && loaded.report.access === "full") {
    const { report } = loaded;
    return (
      <main className="print-root flex-1">
        <style>{pageRules(report)}</style>
        <Toolbar reportId={reportId} />
        <div className="print-sheet">
          <PrintReport report={report} />
        </div>
        {autoprint === "1" && <AutoPrint />}
      </main>
    );
  }

  return (
    <main className="print-root flex-1">
      {loaded.kind === "not_found" && <ReportNotFoundMessage reportId={reportId} />}
      {loaded.kind === "error" && (
        <ReportMessageCard
          icon={<AlertCircle aria-hidden="true" className="size-8 text-critical" />}
          title={REPORT_LOAD_ERROR_TITLE}
        >
          <p role="alert" className="text-base text-ink-600">
            {REPORT_LOAD_ERROR_TEXT}
          </p>
          <Button asChild className="h-10 w-fit px-4">
            <a href={printPath(reportId)}>Try again</a>
          </Button>
        </ReportMessageCard>
      )}
      {loaded.kind === "report" && (
        <ReportMessageCard
          icon={<Lock aria-hidden="true" className="size-8 text-ink-600" />}
          title="This report is locked"
        >
          <p className="text-base text-ink-600">Unlock the full report to download the PDF.</p>
          <Button asChild className="h-10 w-fit px-4">
            <a href={`/reports/${encodeURIComponent(reportId)}`}>Back to the report</a>
          </Button>
        </ReportMessageCard>
      )}
    </main>
  );
}
