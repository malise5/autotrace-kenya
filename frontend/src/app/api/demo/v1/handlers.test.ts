// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiErrorBodySchema,
  CreateSearchResponseSchema,
  EvidenceUrlSchema,
  SearchSchema,
  VehicleReportSchema,
  VerificationResultSchema,
} from "@/lib/api/schemas";
import { encodeSearchId } from "@/lib/demo/search-lifecycle";
import { POST as createSearch } from "./searches/route";
import { GET as getSearch } from "./searches/[searchId]/route";
import { POST as confirmSearch } from "./searches/[searchId]/confirm/route";
import { GET as getReport } from "./reports/[reportId]/route";
import { POST as unlockReport } from "./reports/[reportId]/unlock/route";
import { GET as getEvidenceUrl } from "./evidence/[documentId]/url/route";
import { GET as verifyReport } from "./verify/[reportId]/route";
import { POST as contact } from "./contact/route";

const BASE = "http://localhost:3000/api/demo/v1";
const NOW = Date.UTC(2026, 11, 4, 8, 0, 0);

function ctx<P extends Record<string, string>>(params: P): { params: Promise<P> } {
  return { params: Promise.resolve(params) };
}

function post(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function get(path: string, headers: Record<string, string> = {}): Request {
  return new Request(`${BASE}${path}`, { headers });
}

async function errorCode(res: Response): Promise<string> {
  return ApiErrorBodySchema.parse(await res.json()).error.code;
}

beforeEach(() => {
  vi.stubEnv("DEMO_MODE", "true");
  vi.stubEnv("DEMO_STEP_MS", "1000");
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("POST /searches", () => {
  it("rejects an invalid identifier with invalid_identifier", async () => {
    const res = await createSearch(post("/searches", { identifier: "hello" }));
    expect(res.status).toBe(400);
    const body = ApiErrorBodySchema.parse(await res.json());
    expect(body.error.code).toBe("invalid_identifier");
    expect(body.error.fields?.identifier?.[0]).toMatch(/VIN/);
  });

  it.each([
    ["missing", { foo: 1 }],
    ["not a string", { identifier: 42 }],
  ])("rejects a %s identifier with a user-facing message", async (_label, body) => {
    const res = await createSearch(post("/searches", body));
    expect(res.status).toBe(400);
    const parsed = ApiErrorBodySchema.parse(await res.json());
    expect(parsed.error).toMatchObject({
      code: "invalid_identifier",
      message: "Enter a chassis number or VIN.",
      fields: { identifier: ["Enter a chassis number or VIN."] },
    });
  });

  it("rejects an over-long optional field with validation_error", async () => {
    const res = await createSearch(
      post("/searches", { identifier: "NZE161-7012345", registration_number: "X".repeat(13) }),
    );
    expect(res.status).toBe(400);
    const parsed = ApiErrorBodySchema.parse(await res.json());
    expect(parsed.error.code).toBe("validation_error");
    expect(Object.keys(parsed.error.fields ?? {})).toEqual(["registration_number"]);
  });

  it.each([
    ["not json", "{nope"],
    ["array", [1]],
  ])("rejects a malformed body (%s) with 400", async (_label, body) => {
    const res = await createSearch(post("/searches", body));
    expect(res.status).toBe(400);
    await errorCode(res);
  });

  it("accepts a valid identifier with 202 and a pollable search id", async () => {
    const res = await createSearch(post("/searches", { identifier: " nze161–7012345\n" }));
    expect(res.status).toBe(202);
    const body = CreateSearchResponseSchema.parse(await res.json());
    expect(body).toMatchObject({ status: "queued", is_demo: true });
    expect(body.search_id).toMatch(/^srch_/);

    const poll = await getSearch(
      get(`/searches/${body.search_id}`),
      ctx({ searchId: body.search_id }),
    );
    expect(poll.status).toBe(200);
    const search = SearchSchema.parse(await poll.json());
    expect(search.identifier).toBe("NZE161-7012345");
    expect(search.status).toBe("running");
    expect(poll.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("GET /searches/{id}", () => {
  it("returns 404 for a garbage id", async () => {
    const res = await getSearch(get("/searches/srch_garbage"), ctx({ searchId: "srch_garbage" }));
    expect(res.status).toBe(404);
    expect(await errorCode(res)).toBe("not_found");
  });

  it("completes after six steps, reading DEMO_STEP_MS per request", async () => {
    const searchId = encodeSearchId({ s: "low", t: NOW - 6000, id: "ZRE142-1234567" });
    const done = SearchSchema.parse(
      await (await getSearch(get(`/searches/${searchId}`), ctx({ searchId }))).json(),
    );
    expect(done).toMatchObject({ status: "completed", report_id: "ATK-3LWD-8K2P" });

    vi.stubEnv("DEMO_STEP_MS", "5000");
    const slow = SearchSchema.parse(
      await (await getSearch(get(`/searches/${searchId}`), ctx({ searchId }))).json(),
    );
    expect(slow.status).toBe("running");
  });
});

describe("POST /searches/{id}/confirm", () => {
  const searchId = encodeSearchId({ s: "confirm", t: NOW - 3000, id: "GRX130-6000001" });

  it("confirms a candidate and returns a resumed search with a new id", async () => {
    const res = await confirmSearch(
      post(`/searches/${searchId}/confirm`, { vehicle_id: "veh_grx130_a" }),
      ctx({ searchId }),
    );
    expect(res.status).toBe(200);
    const search = SearchSchema.parse(await res.json());
    expect(search.status).toBe("running");
    expect(search.search_id).not.toBe(searchId);

    vi.setSystemTime(NOW + 4000);
    const poll = await getSearch(
      get(`/searches/${search.search_id}`),
      ctx({ searchId: search.search_id }),
    );
    expect(SearchSchema.parse(await poll.json())).toMatchObject({
      status: "completed",
      report_id: "ATK-5FZQ-1N8S",
    });
  });

  it.each([
    ["an unknown vehicle", { vehicle_id: "veh_other" }],
    ["an empty body", {}],
    ["malformed JSON", "{"],
  ])("rejects %s with 400", async (_label, body) => {
    const res = await confirmSearch(post(`/searches/${searchId}/confirm`, body), ctx({ searchId }));
    expect(res.status).toBe(400);
    await errorCode(res);
  });

  it("returns 409 when the search is not waiting for confirmation", async () => {
    const highId = encodeSearchId({ s: "high", t: NOW, id: "NZE161-7012345" });
    const res = await confirmSearch(
      post(`/searches/${highId}/confirm`, { vehicle_id: "veh_grx130_a" }),
      ctx({ searchId: highId }),
    );
    expect(res.status).toBe(409);
  });

  it("returns 404 for an unknown search", async () => {
    const res = await confirmSearch(
      post("/searches/srch_x/confirm", { vehicle_id: "veh_grx130_a" }),
      ctx({ searchId: "srch_x" }),
    );
    expect(res.status).toBe(404);
  });
});

describe("reports", () => {
  const reportId = "ATK-7Q4M-2X9D";

  it("serves a preview without the unlock cookie", async () => {
    const res = await getReport(get(`/reports/${reportId}`), ctx({ reportId }));
    expect(res.status).toBe(200);
    const report = VehicleReportSchema.parse(await res.json());
    expect(report.access).toBe("preview");
    expect(report.price).toEqual({ amount: 1500, currency: "KES", is_placeholder: true });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("unlocks to full with a Set-Cookie that a following GET honours", async () => {
    const res = await unlockReport(post(`/reports/${reportId}/unlock`, {}), ctx({ reportId }));
    expect(res.status).toBe(200);
    expect(VehicleReportSchema.parse(await res.json()).access).toBe("full");
    const setCookie = res.headers.get("Set-Cookie");
    expect(setCookie).toMatch(
      /^atk_demo_unlocked=.*HttpOnly; SameSite=Lax; Path=\/; Max-Age=86400$/,
    );

    const cookie = setCookie!.split(";")[0]!;
    const again = await getReport(get(`/reports/${reportId}`, { cookie }), ctx({ reportId }));
    expect(VehicleReportSchema.parse(await again.json()).access).toBe("full");

    const other = await getReport(
      get("/reports/ATK-3LWD-8K2P", { cookie }),
      ctx({ reportId: "ATK-3LWD-8K2P" }),
    );
    expect(VehicleReportSchema.parse(await other.json()).access).toBe("preview");
  });

  it("keeps earlier unlocks when unlocking another report", async () => {
    const first = await unlockReport(post(`/reports/${reportId}/unlock`, {}), ctx({ reportId }));
    const cookie = first.headers.get("Set-Cookie")!.split(";")[0]!;
    const second = await unlockReport(
      post("/reports/ATK-3LWD-8K2P/unlock", {}, { cookie }),
      ctx({ reportId: "ATK-3LWD-8K2P" }),
    );
    const both = second.headers.get("Set-Cookie")!.split(";")[0]!;
    for (const id of [reportId, "ATK-3LWD-8K2P"]) {
      const res = await getReport(get(`/reports/${id}`, { cookie: both }), ctx({ reportId: id }));
      expect(VehicleReportSchema.parse(await res.json()).access).toBe("full");
    }
  });

  it("serves the sample report in full", async () => {
    const res = await getReport(get("/reports/ATK-SMPL-0001"), ctx({ reportId: "ATK-SMPL-0001" }));
    const report = VehicleReportSchema.parse(await res.json());
    expect(report).toMatchObject({ access: "full", price: null, report_id: "ATK-SMPL-0001" });
  });

  it.each(["ATK-2BCX-7M5J", "ATK-6HJR-3P7W"])(
    "serves insufficient-data report %s in full, never for sale",
    async (id) => {
      const res = await getReport(get(`/reports/${id}`), ctx({ reportId: id }));
      expect(VehicleReportSchema.parse(await res.json())).toMatchObject({
        access: "full",
        price: null,
      });
      const unlock = await unlockReport(post(`/reports/${id}/unlock`, {}), ctx({ reportId: id }));
      expect(unlock.status).toBe(200);
      expect(VehicleReportSchema.parse(await unlock.json())).toMatchObject({
        access: "full",
        price: null,
      });
      expect(unlock.headers.get("Set-Cookie")).toBeNull();
    },
  );

  it.each(["NOPE", "constructor", "__proto__"])("returns 404 for unknown report %s", async (id) => {
    const res = await getReport(get(`/reports/${id}`), ctx({ reportId: id }));
    expect(res.status).toBe(404);
    expect(await errorCode(res)).toBe("not_found");
    const unlock = await unlockReport(post(`/reports/${id}/unlock`, {}), ctx({ reportId: id }));
    expect(unlock.status).toBe(404);
  });
});

describe("GET /verify/{id}", () => {
  it("returns the masked identifier and status", async () => {
    const res = await verifyReport(
      get("/verify/ATK-7Q4M-2X9D"),
      ctx({ reportId: "ATK-7Q4M-2X9D" }),
    );
    const body = VerificationResultSchema.parse(await res.json());
    expect(body).toMatchObject({
      report_id: "ATK-7Q4M-2X9D",
      identifier_masked: "NZE•••-••••345",
      status: "valid",
      make: "Toyota",
      model: "Fielder",
      is_demo: true,
    });
  });

  it("masks the VIN for VIN-identified vehicles", async () => {
    const res = await verifyReport(
      get("/verify/ATK-9VHN-4T6R"),
      ctx({ reportId: "ATK-9VHN-4T6R" }),
    );
    expect(VerificationResultSchema.parse(await res.json()).identifier_masked).toBe(
      "ZZZ•••••••••••901",
    );
  });

  it("returns 404 for an unknown report", async () => {
    const res = await verifyReport(get("/verify/NOPE"), ctx({ reportId: "NOPE" }));
    expect(res.status).toBe(404);
  });
});

describe("GET /evidence/{id}/url", () => {
  it("returns a short-lived URL to the static demo document", async () => {
    const res = await getEvidenceUrl(
      get("/evidence/doc_7q4m_auction_sheet/url"),
      ctx({ documentId: "doc_7q4m_auction_sheet" }),
    );
    expect(res.status).toBe(200);
    const body = EvidenceUrlSchema.parse(await res.json());
    expect(body.url).toBe("/demo-evidence/auction-sheet-fielder.svg");
    expect(Date.parse(body.expires_at) - NOW).toBe(5 * 60 * 1000);
  });

  it("returns 404 for an unknown document", async () => {
    const res = await getEvidenceUrl(get("/evidence/nope/url"), ctx({ documentId: "nope" }));
    expect(res.status).toBe(404);
  });
});

describe("POST /contact", () => {
  const valid = {
    name: "Jane Wanjiku",
    email: "jane@example.com",
    topic: "general",
    message: "I would like to know which sources you cover.",
  };

  it("accepts a valid message", async () => {
    const res = await contact(post("/contact", valid));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, is_demo: true });
  });

  it("returns field errors for an invalid message", async () => {
    const res = await contact(post("/contact", { ...valid, email: "nope", message: "short" }));
    expect(res.status).toBe(400);
    const body = ApiErrorBodySchema.parse(await res.json());
    expect(body.error.code).toBe("validation_error");
    expect(Object.keys(body.error.fields ?? {}).sort()).toEqual(["email", "message"]);
  });

  it("rejects malformed JSON with 400", async () => {
    const res = await contact(post("/contact", "{"));
    expect(res.status).toBe(400);
  });
});

describe("with DEMO_MODE unset", () => {
  it("every handler returns 404", async () => {
    vi.stubEnv("DEMO_MODE", undefined);
    const searchId = encodeSearchId({ s: "high", t: NOW, id: "NZE161-7012345" });
    const responses = await Promise.all([
      createSearch(post("/searches", { identifier: "NZE161-7012345" })),
      getSearch(get(`/searches/${searchId}`), ctx({ searchId })),
      confirmSearch(
        post(`/searches/${searchId}/confirm`, { vehicle_id: "veh_grx130_a" }),
        ctx({ searchId }),
      ),
      getReport(get("/reports/ATK-SMPL-0001"), ctx({ reportId: "ATK-SMPL-0001" })),
      unlockReport(post("/reports/ATK-7Q4M-2X9D/unlock", {}), ctx({ reportId: "ATK-7Q4M-2X9D" })),
      getEvidenceUrl(
        get("/evidence/doc_7q4m_auction_sheet/url"),
        ctx({ documentId: "doc_7q4m_auction_sheet" }),
      ),
      verifyReport(get("/verify/ATK-7Q4M-2X9D"), ctx({ reportId: "ATK-7Q4M-2X9D" })),
      contact(post("/contact", { name: "x" })),
    ]);
    for (const res of responses) {
      expect(res.status).toBe(404);
      expect(await errorCode(res)).toBe("not_found");
    }
  });
});
