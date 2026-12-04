import { CreateSearchRequestSchema, type CreateSearchResponse } from "@/lib/api/schemas";
import { demoGuard } from "@/lib/demo/guard";
import { errorResponse, fieldErrors, jsonResponse, readJsonBody } from "@/lib/demo/responses";
import { scenarioForIdentifier } from "@/lib/demo/scenarios";
import { encodeSearchId } from "@/lib/demo/search-lifecycle";
import { EMPTY_IDENTIFIER_MESSAGE } from "@/lib/identifiers";

export async function POST(request: Request): Promise<Response> {
  const blocked = demoGuard();
  if (blocked) return blocked;

  const parsed = CreateSearchRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    const identifierIssue = parsed.error.issues.find((issue) => issue.path[0] === "identifier");
    if (identifierIssue) {
      // Custom issues carry the user-facing message naming the accepted formats; a missing or
      // non-string identifier gets the same message as an empty field.
      const message =
        identifierIssue.code === "custom" ? identifierIssue.message : EMPTY_IDENTIFIER_MESSAGE;
      return errorResponse(400, "invalid_identifier", message, { identifier: [message] });
    }
    return errorResponse(
      400,
      "validation_error",
      "Send a JSON body with an identifier.",
      fieldErrors(parsed.error),
    );
  }

  const identifier = parsed.data.identifier;
  const searchId = encodeSearchId({
    s: scenarioForIdentifier(identifier),
    t: Date.now(),
    id: identifier,
  });
  const body: CreateSearchResponse = { search_id: searchId, status: "queued", is_demo: true };
  return jsonResponse(body, { status: 202 });
}
