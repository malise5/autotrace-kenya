import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toPreview } from "@/lib/demo/project";
import { getReportFixture } from "@/lib/demo/scenarios";
import { PREVIEW_PRICE } from "@/lib/pricing";
import { ApiError } from "./client";
import { parsePollMs, queryKeys, useEvidenceUrl, useSearch, useUnlockReport } from "./queries";
import type { FullReport } from "./schemas";

const base = {
  search_id: "s1",
  identifier: "KE-1",
  steps: [],
  providers: [],
  candidates: [],
  report_id: null,
  is_demo: true,
};
const json = (status: string) => new Response(JSON.stringify({ ...base, status }), { status: 200 });

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe("useSearch", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("stops polling once the search is terminal", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json("running"))
      .mockResolvedValueOnce(json("completed"))
      .mockResolvedValue(json("completed"));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useSearch("s1"), { wrapper: wrapper() });

    await waitFor(() => expect(result.current.data?.status).toBe("running"));
    await act(() => vi.advanceTimersByTimeAsync(1500));
    await waitFor(() => expect(result.current.data?.status).toBe("completed"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("flags poll errors but keeps data and keeps polling", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json("running"))
      .mockRejectedValue(new TypeError("offline"));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useSearch("s1"), { wrapper: wrapper() });

    await waitFor(() => expect(result.current.data?.status).toBe("running"));
    await act(() => vi.advanceTimersByTimeAsync(1500));
    await waitFor(() => expect(result.current.isPollError).toBe(true));
    expect(result.current.data?.status).toBe("running");
    const calls = fetchMock.mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(fetchMock.mock.calls.length).toBeGreaterThan(calls);
  });

  it("flags a single dropped poll while retrying, and clears the flag once a poll succeeds", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json("running"))
      .mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValue(json("running"));
    vi.stubGlobal("fetch", fetchMock);
    const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 1000 } } });
    const { result } = renderHook(() => useSearch("s1"), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    await waitFor(() => expect(result.current.data?.status).toBe("running"));
    await act(() => vi.advanceTimersByTimeAsync(1500));
    await waitFor(() => expect(result.current.isPollError).toBe(true));
    expect(result.current.isError).toBe(false);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    await waitFor(() => expect(result.current.isPollError).toBe(false));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry or keep polling on a 404", async () => {
    const fetchMock = vi.fn().mockImplementation(
      async () =>
        new Response(JSON.stringify({ error: { code: "not_found", message: "No such search" } }), {
          status: 404,
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useSearch("missing"), { wrapper: wrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    const calls = fetchMock.mock.calls.length;
    expect(calls).toBe(1);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(fetchMock).toHaveBeenCalledTimes(calls);
  });
});

describe("useEvidenceUrl", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("does not refetch in a loop when a URL expires beyond the longest timer delay", async () => {
    const fetchMock = vi.fn().mockImplementation(
      async () =>
        new Response(
          JSON.stringify({ url: "/demo-evidence/x.svg", expires_at: "2099-01-01T00:00:00Z" }),
          {
            status: 200,
          },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useEvidenceUrl("doc_1", true), { wrapper: wrapper() });

    await waitFor(() => expect(result.current.data?.url).toBe("/demo-evidence/x.svg"));
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("useUnlockReport", () => {
  const full = getReportFixture("ATK-7Q4M-2X9D") as FullReport;
  const respond = (body: unknown) =>
    vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));

  function setup() {
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    function Wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }
    const hook = renderHook(() => useUnlockReport(full.report_id), { wrapper: Wrapper });
    return { client, ...hook };
  }

  afterEach(() => vi.unstubAllGlobals());

  it("caches the full report it returns", async () => {
    vi.stubGlobal("fetch", respond(full));
    const { client, result } = setup();
    await act(() => result.current.mutateAsync());
    expect(client.getQueryData(queryKeys.report(full.report_id))).toMatchObject({ access: "full" });
  });

  it("rejects a 2xx response that is not the full report and leaves the cache alone", async () => {
    vi.stubGlobal("fetch", respond(toPreview(full, PREVIEW_PRICE)));
    const { client, result } = setup();
    const error = await act(() => result.current.mutateAsync().catch((e: unknown) => e));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "contract_violation" });
    expect(client.getQueryData(queryKeys.report(full.report_id))).toBeUndefined();
  });
});

describe("parsePollMs", () => {
  it("uses positive integers and falls back otherwise", () => {
    expect(parsePollMs("250")).toBe(250);
    expect(parsePollMs(undefined)).toBe(1500);
    for (const bad of ["", "0", "-5", "abc", "1.5", "12ms"]) expect(parsePollMs(bad)).toBe(1500);
  });
});
