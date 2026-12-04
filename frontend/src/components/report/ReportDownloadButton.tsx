import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { VehicleReport } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";

export interface ReportDownloadButtonProps {
  reportId: string;
  access: VehicleReport["access"];
  className?: string;
}

/** Path of the printable report; `autoprint` opens the browser's print dialog once fonts have loaded. */
export const printPath = (reportId: string, autoprint = false) =>
  `/reports/${encodeURIComponent(reportId)}/print${autoprint ? "?autoprint=1" : ""}`;

/**
 * Opens the printable report in a new tab, where the browser saves it as a PDF. A real link rather
 * than `window.open`, so mobile popup blockers never swallow it. Only a full report can be downloaded.
 */
export function ReportDownloadButton({ reportId, access, className }: ReportDownloadButtonProps) {
  if (access !== "full") return null;
  return (
    <Button
      asChild
      variant="outline"
      className={cn("h-10 w-full gap-2 bg-surface px-4 text-sm", className)}
    >
      <a href={printPath(reportId, true)} target="_blank" rel="noopener">
        <Download aria-hidden="true" />
        Download PDF
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </Button>
  );
}
