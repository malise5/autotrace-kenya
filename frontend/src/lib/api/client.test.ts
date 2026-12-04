import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, apiFetch } from "./client";

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("apiFetch", () => {
  it("returns parsed data on success", async () => {
    const fn = mockFetch(200, { ok: true });
    await expect(apiFetch("/x", z.object({ ok: z.boolean() }))).resolves.toEqual({ ok: true });
    expect(String(fn.mock.calls[0]?.[0])).toMatch(/\/x$/);
  });

  it("throws ApiError with parsed body on non-2xx", async () => {
    mockFetch(400, {
      error: { code: "invalid_identifier", message: "m", fields: { identifier: ["bad"] } },
    });
    const err = await apiFetch("/x", z.object({})).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      status: 400,
      code: "invalid_identifier",
      message: "m",
      fields: { identifier: ["bad"] },
    });
  });

  it("keeps retry_after_seconds on 429", async () => {
    mockFetch(429, { error: { code: "rate_limited", message: "slow", retry_after_seconds: 30 } });
    await expect(apiFetch("/x", z.object({}))).rejects.toMatchObject({
      status: 429,
      retryAfterSeconds: 30,
    });
  });

  it("throws http_error for an unparseable error body", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>", { status: 502 })),
    );
    await expect(apiFetch("/x", z.object({}))).rejects.toMatchObject({
      status: 502,
      code: "http_error",
    });
  });

  it("throws contract_violation when a 200 fails the schema", async () => {
    mockFetch(200, { ok: "yes" });
    await expect(apiFetch("/x", z.object({ ok: z.boolean() }))).rejects.toMatchObject({
      status: 200,
      code: "contract_violation",
    });
  });

  it("throws network_error when fetch rejects", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))),
    );
    await expect(apiFetch("/x", z.object({}))).rejects.toMatchObject({
      status: 0,
      code: "network_error",
      message: "Could not reach the server. Check your connection and try again.",
    });
  });

  it("rethrows AbortError untouched", async () => {
    const abort = new DOMException("aborted", "AbortError");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(abort)),
    );
    await expect(apiFetch("/x", z.object({}))).rejects.toBe(abort);
  });
});
