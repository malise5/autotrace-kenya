import { z } from "zod";
import type { ApiErrorBody } from "@/lib/api/schemas";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/** JSON response that is never cached: demo data depends on time and cookies. */
export function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: HeadersInit } = {},
): Response {
  const headers = new Headers(init.headers);
  for (const [key, value] of Object.entries(NO_STORE)) headers.set(key, value);
  return Response.json(body, { status: init.status ?? 200, headers });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string[]>,
): Response {
  const body: ApiErrorBody = { error: { code, message, ...(fields ? { fields } : {}) } };
  return jsonResponse(body, { status });
}

export function notFound(message = "Not found."): Response {
  return errorResponse(404, "not_found", message);
}

/** Parses a JSON request body; returns `undefined` when it is missing or malformed. */
export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return (await request.json()) as unknown;
  } catch {
    return undefined;
  }
}

/** Per-field messages from a Zod error, or `undefined` when no field is to blame. */
export function fieldErrors(error: z.ZodError): Record<string, string[]> | undefined {
  const entries = Object.entries(z.flattenError(error).fieldErrors).filter(
    (entry): entry is [string, string[]] => Array.isArray(entry[1]) && entry[1].length > 0,
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}
