import { FileSearch } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** A centred card for a report page that cannot show a report (not found, failed, locked). */
export function ReportMessageCard({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12 sm:py-16">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-card sm:p-8">
        {icon}
        <h1 className="text-[22px] leading-tight font-semibold text-navy-900 sm:text-[28px]">
          {title}
        </h1>
        {children}
      </div>
    </div>
  );
}

export function ReportNotFoundMessage({ reportId }: { reportId: string }) {
  return (
    <ReportMessageCard
      icon={<FileSearch aria-hidden="true" className="size-8 text-ink-600" />}
      title="We couldn't find this report"
    >
      <p className="text-base text-ink-600">
        No report has the ID <span className="font-mono break-all text-ink-900">{reportId}</span>.
        Check the link, or run a new search with the vehicle&apos;s chassis number or VIN.
      </p>
      <Button asChild className="h-10 w-fit px-4">
        <Link href="/#search">Start a new search</Link>
      </Button>
    </ReportMessageCard>
  );
}

export const REPORT_LOAD_ERROR_TITLE = "We couldn't load this report";
export const REPORT_LOAD_ERROR_TEXT =
  "Something went wrong on our side or the connection dropped. Your report is safe — try again in a moment.";
