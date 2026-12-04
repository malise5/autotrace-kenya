import type { z } from "zod";
import { ApiErrorBodySchema } from "./schemas";

const CLIENT_DEFAULT_BASE = "/api/demo/v1";
const SERVER_DEFAULT_BASE = "http://localhost:3000/api/demo/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string[]>;
  readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    extra: { fields?: Record<string, string[]>; retryAfterSeconds?: number } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = extra.fields;
    this.retryAfterSeconds = extra.retryAfterSeconds;
  }
}

export function apiBaseUrl(): string {
  const base =
    typeof window === "undefined"
      ? (process.env.API_INTERNAL_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL)
      : process.env.NEXT_PUBLIC_API_BASE_URL;
  const fallback = typeof window === "undefined" ? SERVER_DEFAULT_BASE : CLIENT_DEFAULT_BASE;
  return (base || fallback).replace(/\/+$/, "");
}

async function readJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return undefined;
  }
}

export async function apiFetch<S extends z.ZodType>(
  path: string,
  schema: S,
  init?: RequestInit,
): Promise<z.infer<S>> {
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  if (init?.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}${path}`, { ...init, headers });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(
      0,
      "network_error",
      "Could not reach the server. Check your connection and try again.",
    );
  }
  const body = await readJson(res);

  if (!res.ok) {
    const parsed = ApiErrorBodySchema.safeParse(body);
    if (parsed.success) {
      const { code, message, fields, retry_after_seconds } = parsed.data.error;
      throw new ApiError(res.status, code, message, {
        fields,
        retryAfterSeconds: retry_after_seconds,
      });
    }
    throw new ApiError(res.status, "http_error", `Request failed with status ${res.status}.`);
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(
      res.status,
      "contract_violation",
      "The server response did not match the expected contract.",
    );
  }
  return result.data;
}
