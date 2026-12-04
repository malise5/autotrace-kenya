import { demoGuard } from "@/lib/demo/guard";
import { jsonResponse, notFound } from "@/lib/demo/responses";
import { decodeSearchId, deriveSearch, stepMsFromEnv } from "@/lib/demo/search-lifecycle";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ searchId: string }> },
): Promise<Response> {
  const blocked = demoGuard();
  if (blocked) return blocked;

  const { searchId } = await params;
  const now = Date.now();
  const state = decodeSearchId(searchId, now);
  if (state === null) return notFound("Search not found.");
  return jsonResponse(deriveSearch(state, now, stepMsFromEnv()));
}
