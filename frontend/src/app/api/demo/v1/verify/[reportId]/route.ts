import type { VerificationResult } from "@/lib/api/schemas";
import { demoGuard } from "@/lib/demo/guard";
import { jsonResponse, notFound } from "@/lib/demo/responses";
import { getReportFixture } from "@/lib/demo/scenarios";
import { maskIdentifier } from "@/lib/identifiers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  const blocked = demoGuard();
  if (blocked) return blocked;

  const { reportId } = await params;
  const report = getReportFixture(reportId);
  if (report === null) return notFound("Report not found.");

  const { vehicle } = report;
  const body: VerificationResult = {
    report_id: report.report_id,
    identifier_masked: maskIdentifier(vehicle.vin ?? vehicle.chassis_number),
    make: vehicle.make,
    model: vehicle.model,
    year: vehicle.year,
    generated_at: report.generated_at,
    status: "valid",
    is_demo: true,
  };
  return jsonResponse(body);
}
