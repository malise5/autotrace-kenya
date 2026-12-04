// @vitest-environment node
import { describe, expect, it } from "vitest";
import { SearchSchema } from "@/lib/api/schemas";
import {
  DEFAULT_STEP_MS,
  confirmSearchState,
  decodeSearchId,
  deriveSearch,
  encodeSearchId,
  stepMsFromEnv,
  type SearchState,
} from "./search-lifecycle";

const T = Date.UTC(2026, 11, 4, 8, 0, 0);
const STEP = 1000;

const high: SearchState = { s: "high", t: T, id: "NZE161-7012345" };
const confirm: SearchState = { s: "confirm", t: T, id: "GRX130-6000001" };
const noMatch: SearchState = { s: "no_match", t: T, id: "ABC123-0000001" };

function b64(value: unknown): string {
  return `srch_${Buffer.from(JSON.stringify(value)).toString("base64url")}`;
}

describe("search ids", () => {
  it("round-trips through encode and decode", () => {
    for (const s of [high, confirm, noMatch, { ...confirm, v: "veh_grx130_b" }]) {
      const id = encodeSearchId(s);
      expect(id).toMatch(/^srch_[A-Za-z0-9_-]+$/);
      expect(decodeSearchId(id, T)).toEqual(s);
    }
  });

  it.each([
    ["garbage", "srch_garbage"],
    ["no prefix", Buffer.from(JSON.stringify(high)).toString("base64url")],
    ["empty", "srch_"],
    ["not JSON", `srch_${Buffer.from("{nope").toString("base64url")}`],
    ["extra keys", b64({ ...high, x: 1 })],
    ["wrong scenario for identifier", b64({ ...high, s: "low" })],
    ["non-normalized identifier", b64({ ...high, id: "nze161-7012345" })],
    ["invalid identifier", b64({ s: "no_match", t: T, id: "HELLO" })],
    ["vehicle on a non-confirm scenario", b64({ ...high, v: "veh_grx130_a" })],
    ["unknown candidate", b64({ ...confirm, v: "veh_other" })],
    ["future start time", b64({ ...high, t: T + 61_000 })],
    ["absurd start time", b64({ ...high, t: 12 })],
    ["non-integer time", b64({ ...high, t: T + 0.5 })],
    ["oversized", `srch_${"A".repeat(600)}`],
    ["array payload", b64([high])],
  ])("returns null for %s", (_label, id) => {
    expect(decodeSearchId(id, T)).toBeNull();
  });

  it("tolerates small clock skew", () => {
    expect(decodeSearchId(encodeSearchId({ ...high, t: T + 30_000 }), T)).not.toBeNull();
  });
});

describe("deriveSearch", () => {
  it("starts with the first step active and providers pending", () => {
    const search = deriveSearch(high, T, STEP);
    expect(SearchSchema.parse(search)).toEqual(search);
    expect(search.status).toBe("running");
    expect(search.identifier).toBe("NZE161-7012345");
    expect(search.is_demo).toBe(true);
    expect(search.steps.map((s) => s.state)).toEqual([
      "active",
      "pending",
      "pending",
      "pending",
      "pending",
      "pending",
    ]);
    expect(search.steps.map((s) => s.key)).toEqual([
      "validating",
      "identifying",
      "country_records",
      "mileage",
      "accidents",
      "report",
    ]);
    expect(search.providers.every((p) => p.state === "pending")).toBe(true);
    expect(search.report_id).toBeNull();
  });

  it("marks step i done after (i+1) steps", () => {
    const search = deriveSearch(high, T + 3 * STEP, STEP);
    expect(search.steps.map((s) => s.state)).toEqual([
      "done",
      "done",
      "done",
      "active",
      "pending",
      "pending",
    ]);
  });

  it("queries providers from step 2 and settles them between steps 3 and 5", () => {
    expect(
      deriveSearch(high, T + 2 * STEP, STEP).providers.every((p) => p.state === "querying"),
    ).toBe(true);
    expect(
      deriveSearch(high, T + 3 * STEP - 1, STEP).providers.every((p) => p.state === "querying"),
    ).toBe(true);
    const mid = deriveSearch(high, T + 4 * STEP, STEP).providers.map((p) => p.state);
    expect(mid).toContain("querying");
    expect(mid.some((s) => s !== "querying")).toBe(true);
    const settled = deriveSearch(high, T + 5 * STEP, STEP).providers;
    expect(settled.some((p) => p.state === "querying")).toBe(false);
    expect(settled).toContainEqual(
      expect.objectContaining({
        name: "DEMO UK Roadworthiness Records",
        state: "unavailable",
        message: expect.any(String),
      }),
    );
    expect(settled).toContainEqual(
      expect.objectContaining({
        provider_id: "demo-jp-auction",
        state: "completed",
        records_found: 1,
      }),
    );
  });

  it("completes with the report id at 6 steps", () => {
    expect(deriveSearch(high, T + 6 * STEP - 1, STEP).status).toBe("running");
    const done = deriveSearch(high, T + 6 * STEP, STEP);
    expect(done.status).toBe("completed");
    expect(done.report_id).toBe("ATK-7Q4M-2X9D");
    expect(done.steps.every((s) => s.state === "done")).toBe(true);
    expect(SearchSchema.parse(done)).toEqual(done);
  });

  it("ends in no_match with every provider reporting no records", () => {
    expect(deriveSearch(noMatch, T + 5 * STEP, STEP).status).toBe("running");
    const done = deriveSearch(noMatch, T + 6 * STEP, STEP);
    expect(done.status).toBe("no_match");
    expect(done.report_id).toBeNull();
    expect(done.providers.length).toBeGreaterThan(0);
    expect(done.providers.every((p) => p.state === "no_records")).toBe(true);
    expect(done.steps.at(-1)!.state).toBe("skipped");
  });

  it("pauses at needs_confirmation after the identifying step", () => {
    expect(deriveSearch(confirm, T + 2 * STEP - 1, STEP).status).toBe("running");
    for (const now of [T + 2 * STEP, T + 60 * STEP]) {
      const paused = deriveSearch(confirm, now, STEP);
      expect(paused.status).toBe("needs_confirmation");
      expect(paused.steps.map((s) => s.state)).toEqual([
        "done",
        "done",
        "pending",
        "pending",
        "pending",
        "pending",
      ]);
      expect(paused.candidates.map((c) => c.vehicle_id)).toEqual(["veh_grx130_a", "veh_grx130_b"]);
      expect(paused.providers.every((p) => p.state === "pending")).toBe(true);
    }
  });

  it("resumes after confirmation and completes with the chosen vehicle's report", () => {
    const confirmed = confirmSearchState(confirm, "veh_grx130_b", T + 10 * STEP);
    expect(confirmed).toEqual({ ...confirm, t: T + 10 * STEP, v: "veh_grx130_b" });
    const resumed = deriveSearch(confirmed!, T + 10 * STEP, STEP);
    expect(resumed.status).toBe("running");
    expect(resumed.candidates).toEqual([]);
    expect(resumed.steps.map((s) => s.state)).toEqual([
      "done",
      "done",
      "active",
      "pending",
      "pending",
      "pending",
    ]);
    const done = deriveSearch(confirmed!, T + 14 * STEP, STEP);
    expect(done.status).toBe("completed");
    expect(done.report_id).toBe("ATK-6HJR-3P7W");
  });

  it("refuses confirmation of unknown vehicles or searches that are not waiting", () => {
    expect(confirmSearchState(confirm, "veh_other", T)).toBeNull();
    expect(confirmSearchState(high, "veh_grx130_a", T)).toBeNull();
    expect(confirmSearchState({ ...confirm, v: "veh_grx130_a" }, "veh_grx130_b", T)).toBeNull();
  });

  it("handles a zero step duration", () => {
    expect(deriveSearch(high, T, 0).status).toBe("completed");
  });
});

describe("stepMsFromEnv", () => {
  it.each([
    [undefined, DEFAULT_STEP_MS],
    ["", DEFAULT_STEP_MS],
    ["abc", DEFAULT_STEP_MS],
    ["-5", DEFAULT_STEP_MS],
    ["1e9", DEFAULT_STEP_MS],
    ["1.5", DEFAULT_STEP_MS],
    ["0", 0],
    ["250", 250],
  ])("%j → %d", (raw, expected) => {
    expect(stepMsFromEnv(raw)).toBe(expected);
  });

  it("defaults to 1200 ms", () => {
    expect(DEFAULT_STEP_MS).toBe(1200);
  });
});
