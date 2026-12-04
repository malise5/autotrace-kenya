import { demoGuard } from "@/lib/demo/guard";
import { toFull } from "@/lib/demo/project";
import { jsonResponse, notFound } from "@/lib/demo/responses";
import { getReportFixture, isSellable } from "@/lib/demo/scenarios";
import { readUnlocked, withUnlocked } from "@/lib/demo/unlock-cookie";
import { PREVIEW_PRICE } from "@/lib/pricing";

/** Demo unlock: no payment is taken. Reports that are never sold are already full and set no cookie. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  const blocked = demoGuard();
  if (blocked) return blocked;

  const { reportId } = await params;
  const report = getReportFixture(reportId);
  if (report === null) return notFound("Report not found.");
  if (!isSellable(report)) return jsonResponse(toFull(report, null));

  const unlocked = readUnlocked(request.headers.get("cookie"));
  return jsonResponse(toFull(report, PREVIEW_PRICE), {
    headers: { "Set-Cookie": withUnlocked(unlocked, report.report_id) },
  });
}
