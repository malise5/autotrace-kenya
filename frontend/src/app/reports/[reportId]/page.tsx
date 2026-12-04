import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/SiteShell";
import { ReportPageView } from "@/components/report/ReportPageView";

type Params = { params: Promise<{ reportId: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { reportId } = await params;
  return {
    title: `Vehicle report ${reportId}`,
    robots: { index: false, follow: false },
  };
}

export default async function ReportPage({ params }: Params) {
  const { reportId } = await params;
  return (
    <SiteShell>
      <ReportPageView reportId={reportId} />
    </SiteShell>
  );
}
