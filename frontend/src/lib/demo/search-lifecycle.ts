/**
 * Stateless demo search lifecycle (spec section 15). The search ID encodes the scenario,
 * start time and identifier; each poll derives progress from elapsed time, so the demo
 * behaves the same in dev, tests and a deployed preview without any server-side store.
 */
import { z } from "zod";
import type { ProviderState, Search, SearchProvider, SearchStep } from "@/lib/api/schemas";
import { classifyIdentifier, normalizeIdentifier } from "@/lib/identifiers";
import { SEARCH_STEPS } from "@/lib/search-steps";
import { DEFAULT_PROVIDERS, SCENARIOS, getReportFixture, scenarioForIdentifier } from "./scenarios";

export const DEFAULT_STEP_MS = 1200;
const MAX_STEP_MS = 60_000;
const PREFIX = "srch_";
const MAX_SEARCH_ID_LENGTH = 512;
/** Searches cannot start before the demo existed or more than this far in the future (clock skew). */
const MIN_START_MS = Date.UTC(2024, 0, 1);
const MAX_FUTURE_SKEW_MS = 60_000;

/** Steps completed before a search with several matching vehicles pauses for confirmation. */
const CONFIRMATION_STEP = 2;
const PROVIDERS_START_STEP = 2;
const PROVIDERS_SETTLE_FROM_STEP = 3;
const PROVIDERS_SETTLE_STEPS = 2;

const PROVIDER_MESSAGES: Partial<Record<ProviderState, string>> = {
  no_records: "No records held for this vehicle.",
  unavailable: "Provider did not respond within 30 s.",
  timed_out: "Provider timed out before returning all records.",
  not_applicable: "Not applicable to this vehicle's country of origin.",
};

const SearchStateSchema = z.strictObject({
  s: z.enum(["high", "low", "medium", "confirm", "insufficient", "no_match"]),
  t: z.number().int().min(MIN_START_MS).max(Number.MAX_SAFE_INTEGER),
  id: z.string().min(1).max(32),
  v: z.string().min(1).max(64).optional(),
});
export type SearchState = z.infer<typeof SearchStateSchema>;

export function stepMsFromEnv(raw: string | undefined = process.env.DEMO_STEP_MS): number {
  if (raw === undefined || !/^\d{1,5}$/.test(raw)) return DEFAULT_STEP_MS;
  const value = Number(raw);
  return value <= MAX_STEP_MS ? value : DEFAULT_STEP_MS;
}

export function encodeSearchId(state: SearchState): string {
  const canonical: SearchState = {
    s: state.s,
    t: state.t,
    id: state.id,
    ...(state.v === undefined ? {} : { v: state.v }),
  };
  return PREFIX + Buffer.from(JSON.stringify(canonical), "utf8").toString("base64url");
}

function isCandidate(vehicleId: string): boolean {
  return SCENARIOS.confirm.candidates.some((c) => c.candidate.vehicle_id === vehicleId);
}

/** Parses a search ID; returns `null` for anything malformed, tampered with or implausible. Never throws. */
export function decodeSearchId(searchId: string, now: number = Date.now()): SearchState | null {
  if (searchId.length > MAX_SEARCH_ID_LENGTH || !searchId.startsWith(PREFIX)) return null;
  const payload = searchId.slice(PREFIX.length);
  if (!/^[A-Za-z0-9_-]+$/.test(payload)) return null;

  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  const parsed = SearchStateSchema.safeParse(json);
  if (!parsed.success) return null;
  const state = parsed.data;

  if (state.t > now + MAX_FUTURE_SKEW_MS) return null;
  if (normalizeIdentifier(state.id) !== state.id || classifyIdentifier(state.id) === null)
    return null;
  if (scenarioForIdentifier(state.id) !== state.s) return null;
  if (state.v !== undefined && (state.s !== "confirm" || !isCandidate(state.v))) return null;
  return state;
}

/** State after the user picks a vehicle; `null` when the search is not a pending confirmation or the vehicle is not a candidate. */
export function confirmSearchState(
  state: SearchState,
  vehicleId: string,
  now: number,
): SearchState | null {
  if (state.s !== "confirm" || state.v !== undefined || !isCandidate(vehicleId)) return null;
  return { ...state, t: now, v: vehicleId };
}

function resolvedReportId(state: SearchState): string | null {
  if (state.s === "no_match") return null;
  if (state.s !== "confirm") return SCENARIOS[state.s].report_id;
  const chosen = SCENARIOS.confirm.candidates.find((c) => c.candidate.vehicle_id === state.v);
  return chosen?.report_id ?? null;
}

interface ProviderPlan {
  provider: Omit<SearchProvider, "state">;
  finalState: ProviderState;
  records: number;
}

function providerPlans(reportId: string | null): ProviderPlan[] {
  const report = reportId === null ? null : getReportFixture(reportId);
  if (report === null) {
    return DEFAULT_PROVIDERS.map((provider) => ({
      provider,
      finalState: "no_records",
      records: 0,
    }));
  }
  return report.sources.map((s) => ({
    provider: { provider_id: s.provider_id, name: s.organization, country: s.country },
    finalState: s.state,
    records: s.records_contributed,
  }));
}

function providerView(plan: ProviderPlan, state: ProviderState): SearchProvider {
  const view: SearchProvider = { ...plan.provider, state };
  if (state === "completed") view.records_found = plan.records;
  if (state === "no_records") view.records_found = 0;
  const message = PROVIDER_MESSAGES[state];
  if (message !== undefined) view.message = message;
  return view;
}

/**
 * Pure: progress at `now` for a search started at `state.t`, with `stepMs` per step.
 * Step `i` is done after `(i + 1) * stepMs`; providers query from step 2 and settle between
 * steps 3 and 5; the search ends at `6 * stepMs`. A search matching several vehicles pauses
 * after step 2 until confirmed, then resumes from step 3 at the confirmation time.
 */
export function deriveSearch(state: SearchState, now: number, stepMs: number): Search {
  const awaitingConfirmation = state.s === "confirm" && state.v === undefined;
  const resumeOffset =
    state.s === "confirm" && state.v !== undefined ? CONFIRMATION_STEP * stepMs : 0;
  const elapsed = Math.max(0, now - state.t) + resumeOffset;
  const at = (step: number) => elapsed >= step * stepMs;

  let doneCount = SEARCH_STEPS.findIndex((_, i) => !at(i + 1));
  if (doneCount === -1) doneCount = SEARCH_STEPS.length;
  const paused = awaitingConfirmation && doneCount >= CONFIRMATION_STEP;
  if (paused) doneCount = CONFIRMATION_STEP;
  const finished = doneCount === SEARCH_STEPS.length;

  const reportId = resolvedReportId(state);
  const noMatch = state.s === "no_match";

  const steps: SearchStep[] = SEARCH_STEPS.map((step, i) => {
    let stepState: SearchStep["state"] = "pending";
    if (i < doneCount) stepState = "done";
    else if (i === doneCount && !paused) stepState = "active";
    if (finished && noMatch && step.key === "report") stepState = "skipped";
    return { ...step, state: stepState };
  });

  const plans = providerPlans(awaitingConfirmation ? null : reportId);
  const providers = plans.map((plan, k) => {
    if (awaitingConfirmation || !at(PROVIDERS_START_STEP)) return providerView(plan, "pending");
    const settleAt =
      PROVIDERS_SETTLE_FROM_STEP * stepMs +
      Math.round((PROVIDERS_SETTLE_STEPS * stepMs * (k + 1)) / plans.length);
    return providerView(plan, elapsed >= settleAt ? plan.finalState : "querying");
  });

  let status: Search["status"] = "running";
  if (paused) status = "needs_confirmation";
  else if (finished) status = noMatch ? "no_match" : "completed";

  return {
    search_id: encodeSearchId(state),
    status,
    identifier: state.id,
    steps,
    providers,
    candidates: paused ? SCENARIOS.confirm.candidates.map((c) => c.candidate) : [],
    report_id: status === "completed" ? reportId : null,
    is_demo: true,
  };
}
