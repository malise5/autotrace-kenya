"use client";

import { useMutation, useQuery, useQueryClient, type Query } from "@tanstack/react-query";
import { ApiError, apiFetch } from "./client";
import {
  ContactResponseSchema,
  CreateSearchResponseSchema,
  EvidenceUrlSchema,
  FullReportSchema,
  SearchSchema,
  VehicleReportSchema,
  type ConfirmSearchRequest,
  type ContactRequest,
  type CreateSearchRequest,
  type EvidenceUrl,
  type Search,
} from "./schemas";

const DEFAULT_SEARCH_POLL_MS = 1500;

/** Parses a poll interval override; anything that is not a positive integer falls back to the default. */
export function parsePollMs(raw: string | undefined): number {
  if (raw === undefined || !/^\d+$/.test(raw.trim())) return DEFAULT_SEARCH_POLL_MS;
  const value = Number(raw);
  return value > 0 ? value : DEFAULT_SEARCH_POLL_MS;
}

// Referenced literally so Next inlines it at build time.
export const SEARCH_POLL_MS = parsePollMs(process.env.NEXT_PUBLIC_SEARCH_POLL_MS);

const TERMINAL_STATUSES: ReadonlySet<Search["status"]> = new Set([
  "completed",
  "needs_confirmation",
  "no_match",
  "failed",
]);

export function isTerminalSearchStatus(status: Search["status"]): boolean {
  return TERMINAL_STATUSES.has(status);
}

const isClientError = (error: unknown): boolean =>
  error instanceof ApiError && error.status >= 400 && error.status < 500;

export const queryKeys = {
  search: (id: string) => ["search", id] as const,
  report: (id: string) => ["report", id] as const,
  evidenceUrl: (documentId: string) => ["evidence-url", documentId] as const,
};

const post = (body?: unknown): RequestInit => ({
  method: "POST",
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

const enc = encodeURIComponent;

export function useCreateSearch() {
  return useMutation({
    mutationFn: (input: CreateSearchRequest) =>
      apiFetch("/searches", CreateSearchResponseSchema, post(input)),
  });
}

export function useSendContact() {
  return useMutation({
    mutationFn: (input: ContactRequest) => apiFetch("/contact", ContactResponseSchema, post(input)),
  });
}

export function useSearch(searchId: string, opts: { pollMs?: number } = {}) {
  const pollMs = opts.pollMs ?? SEARCH_POLL_MS;
  const query = useQuery({
    queryKey: queryKeys.search(searchId),
    queryFn: ({ signal }) => apiFetch(`/searches/${enc(searchId)}`, SearchSchema, { signal }),
    retry: (failureCount, error) => !isClientError(error) && failureCount < 3,
    refetchInterval: (q: Query<Search>) =>
      isClientError(q.state.error) || (q.state.data && isTerminalSearchStatus(q.state.data.status))
        ? false
        : pollMs,
  });
  // A failed poll keeps the last good data on screen; the UI shows a soft warning from the first
  // failure (while the query retries) until a poll succeeds again, so progress never freezes unexplained.
  const pollFailing = query.isError || query.failureCount > 0;
  return { ...query, isPollError: pollFailing && query.data !== undefined };
}

export function useConfirmSearch(searchId: string) {
  return useMutation({
    mutationFn: (input: ConfirmSearchRequest) =>
      apiFetch(`/searches/${enc(searchId)}/confirm`, SearchSchema, post(input)),
  });
}

export function useReport(reportId: string) {
  return useQuery({
    queryKey: queryKeys.report(reportId),
    queryFn: ({ signal }) => apiFetch(`/reports/${enc(reportId)}`, VehicleReportSchema, { signal }),
  });
}

export function useUnlockReport(reportId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // A successful unlock must return the full report; anything else is a contract violation
    // (ApiError), never a preview silently cast to a full report.
    mutationFn: () => apiFetch(`/reports/${enc(reportId)}/unlock`, FullReportSchema, post()),
    onSuccess: (full) => {
      queryClient.setQueryData(queryKeys.report(reportId), full);
    },
  });
}

/** Refresh signed evidence URLs this long before they expire, so a rendered link never points at a dead URL. */
const EVIDENCE_URL_MARGIN_MS = 30_000;
/**
 * Cap on how long a URL is treated as fresh. Timers longer than ~24.8 days overflow and fire at
 * once, so an unusually long-lived URL would otherwise be refetched in a tight loop.
 */
const MAX_EVIDENCE_URL_FRESH_MS = 24 * 60 * 60 * 1000;

function evidenceUrlFreshFor(data: EvidenceUrl | undefined): number {
  if (!data) return 0;
  const expires = Date.parse(data.expires_at);
  return Number.isNaN(expires)
    ? 0
    : Math.min(
        MAX_EVIDENCE_URL_FRESH_MS,
        Math.max(0, expires - Date.now() - EVIDENCE_URL_MARGIN_MS),
      );
}

/**
 * Short-lived URL for an evidence document, fetched ahead of the click so the UI can render a
 * real link (opening a window after an await is blocked by mobile browsers).
 */
export function useEvidenceUrl(documentId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.evidenceUrl(documentId),
    queryFn: ({ signal }) =>
      apiFetch(`/evidence/${enc(documentId)}/url`, EvidenceUrlSchema, { signal }),
    enabled,
    staleTime: (q: Query<EvidenceUrl>) => evidenceUrlFreshFor(q.state.data),
    refetchInterval: (q: Query<EvidenceUrl>) =>
      q.state.data ? Math.max(1_000, evidenceUrlFreshFor(q.state.data)) : false,
    refetchOnWindowFocus: true,
  });
}
