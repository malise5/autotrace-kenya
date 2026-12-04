import { demoGuard } from "@/lib/demo/guard";
import { projectReport } from "@/lib/demo/project";
import { jsonResponse, notFound } from "@/lib/demo/responses";
import { getReportFixture } from "@/lib/demo/scenarios";
import { readUnlocked } from "@/lib/demo/unlock-cookie";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  const blocked = demoGuard();
  if (blocked) return blocked;

  const { reportId } = await params;
  const report = getReportFixture(reportId);
  if (report === null) return notFound("Report not found.");
  return jsonResponse(projectReport(report, readUnlocked(request.headers.get("cookie"))));
}
