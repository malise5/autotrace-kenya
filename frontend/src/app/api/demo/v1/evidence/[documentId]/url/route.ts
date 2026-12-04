import type { EvidenceUrl } from "@/lib/api/schemas";
import { demoGuard } from "@/lib/demo/guard";
import { jsonResponse, notFound } from "@/lib/demo/responses";
import { evidenceFileFor, findEvidenceDocument } from "@/lib/demo/scenarios";

const URL_TTL_MS = 5 * 60 * 1000;

/** Demo stand-in for a short-lived signed URL: points at a static, DEMO-stamped illustration. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ documentId: string }> },
): Promise<Response> {
  const blocked = demoGuard();
  if (blocked) return blocked;

  const { documentId } = await params;
  const document = findEvidenceDocument(documentId);
  const file = document === null ? null : evidenceFileFor(document);
  if (file === null) return notFound("Document not found.");

  const body: EvidenceUrl = {
    url: `/demo-evidence/${file}`,
    expires_at: new Date(Date.now() + URL_TTL_MS).toISOString().replace(/\.\d{3}Z$/, "Z"),
  };
  return jsonResponse(body);
}
