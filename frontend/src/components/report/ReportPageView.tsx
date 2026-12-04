"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { useReport } from "@/lib/api/queries";
import { ReportDownloadButton } from "./ReportDownloadButton";
import {
  REPORT_LOAD_ERROR_TEXT,
  REPORT_LOAD_ERROR_TITLE,
  ReportMessageCard,
  ReportNotFoundMessage,
} from "./ReportMessages";
import { ReportView } from "./ReportView";
import { VehicleReportSkeleton } from "./VehicleReportSkeleton";

export function ReportPageView({ reportId }: { reportId: string }) {
  const query = useReport(reportId);

  if (query.data) {
    return (
      <ReportView
        report={query.data}
        actions={
          <ReportDownloadButton reportId={query.data.report_id} access={query.data.access} />
        }
      />
    );
  }

  if (query.error instanceof ApiError && query.error.status === 404) {
    return <ReportNotFoundMessage reportId={reportId} />;
  }

  if (query.isError) {
    return (
      <ReportMessageCard
        icon={<AlertCircle aria-hidden="true" className="size-8 text-critical" />}
        title={REPORT_LOAD_ERROR_TITLE}
      >
        <p role="alert" className="text-base text-ink-600">
          {REPORT_LOAD_ERROR_TEXT}
        </p>
        <Button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className="h-10 w-fit px-4"
        >
          Try again
        </Button>
      </ReportMessageCard>
    );
  }

  return <VehicleReportSkeleton />;
}
