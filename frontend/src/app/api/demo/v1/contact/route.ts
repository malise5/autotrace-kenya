import { ContactRequestSchema } from "@/lib/api/schemas";
import { demoGuard } from "@/lib/demo/guard";
import { errorResponse, fieldErrors, jsonResponse, readJsonBody } from "@/lib/demo/responses";

/** Demo contact form: validates and acknowledges; nothing is stored or sent. */
export async function POST(request: Request): Promise<Response> {
  const blocked = demoGuard();
  if (blocked) return blocked;

  const parsed = ContactRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return errorResponse(
      400,
      "validation_error",
      "Check the highlighted fields.",
      fieldErrors(parsed.error),
    );
  }
  return jsonResponse({ ok: true, is_demo: true });
}
