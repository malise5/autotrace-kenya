"use client";

import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { SiteShell } from "@/components/layout/SiteShell";
import {
  REPORT_LOAD_ERROR_TEXT,
  REPORT_LOAD_ERROR_TITLE,
  ReportMessageCard,
} from "@/components/report/ReportMessages";
import { Button } from "@/components/ui/button";

/** Report error boundary: says which report failed and offers a retry, inside the site chrome. */
export default function ReportError({ error, retry }: { error: unknown; retry: () => void }) {
  const { reportId } = useParams<{ reportId: string }>();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <SiteShell>
      <ReportMessageCard
        icon={<AlertCircle aria-hidden="true" className="size-8 text-critical" />}
        title={REPORT_LOAD_ERROR_TITLE}
      >
        <p className="text-sm text-ink-600">
          Report <span className="font-mono break-all text-ink-900">{reportId}</span>
        </p>
        <p role="alert" className="text-base text-ink-600">
          {REPORT_LOAD_ERROR_TEXT}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => retry()} className="h-10 px-4">
            Try again
          </Button>
          <Button asChild variant="outline" className="h-10 px-4">
            <Link href="/#search">Start a new search</Link>
          </Button>
        </div>
      </ReportMessageCard>
    </SiteShell>
  );
}
