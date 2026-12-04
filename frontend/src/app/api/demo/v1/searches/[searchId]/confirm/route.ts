import { ConfirmSearchRequestSchema } from "@/lib/api/schemas";
import { demoGuard } from "@/lib/demo/guard";
import { errorResponse, jsonResponse, notFound, readJsonBody } from "@/lib/demo/responses";
import {
  confirmSearchState,
  decodeSearchId,
  deriveSearch,
  stepMsFromEnv,
} from "@/lib/demo/search-lifecycle";

/**
 * Confirms which matching vehicle the user meant. The demo is stateless, so the response
 * carries a new `search_id`; the client continues polling that ID.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ searchId: string }> },
): Promise<Response> {
  const blocked = demoGuard();
  if (blocked) return blocked;

  const { searchId } = await params;
  const now = Date.now();
  const state = decodeSearchId(searchId, now);
  if (state === null) return notFound("Search not found.");

  const parsed = ConfirmSearchRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return errorResponse(400, "validation_error", "Choose one of the matching vehicles.", {
      vehicle_id: ["Choose one of the matching vehicles."],
    });
  }

  const stepMs = stepMsFromEnv();
  if (deriveSearch(state, now, stepMs).status !== "needs_confirmation") {
    return errorResponse(
      409,
      "invalid_state",
      "This search is not waiting for a vehicle to be confirmed.",
    );
  }

  const confirmed = confirmSearchState(state, parsed.data.vehicle_id, now);
  if (confirmed === null) {
    return errorResponse(
      400,
      "invalid_vehicle",
      "That vehicle is not one of the matches for this search.",
      {
        vehicle_id: ["Choose one of the matching vehicles."],
      },
    );
  }
  return jsonResponse(deriveSearch(confirmed, now, stepMs));
}
