import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Search } from "@/lib/api/schemas";
import { CandidatePicker } from "./CandidatePicker";
import { SearchProgress } from "./SearchProgress";
import { SearchProgressView } from "./SearchProgressView";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const search = (over: Partial<Search> = {}): Search => ({
  search_id: "srch_1",
  status: "running",
  identifier: "NZE161-7012345",
  steps: [
    { key: "validating", label: "Validating vehicle identifier", state: "done" },
    { key: "identifying", label: "Identifying vehicle", state: "done" },
    { key: "country_records", label: "Checking available country records", state: "active" },
    { key: "mileage", label: "Retrieving historical mileage", state: "pending" },
    { key: "accidents", label: "Checking accident records", state: "pending" },
    { key: "report", label: "Preparing vehicle report", state: "pending" },
  ],
  providers: [
    {
      provider_id: "a",
      name: "DEMO Auction Records Japan",
      country: "JP",
      state: "completed",
      records_found: 4,
    },
    {
      provider_id: "b",
      name: "DEMO UK Roadworthiness Records",
      country: "GB",
      state: "unavailable",
      message: "Provider did not respond within 30 s.",
    },
  ],
  candidates: [],
  report_id: null,
  is_demo: true,
  ...over,
});

describe("SearchProgress", () => {
  it("renders the six step labels in order with the active step marked", () => {
    render(<SearchProgress search={search()} isPollError={false} />);
    const items = screen.getAllByRole("listitem").slice(0, 6);
    expect(items.map((li) => li.textContent?.replace(/(Done|In progress|Waiting)$/, ""))).toEqual([
      "Validating vehicle identifier",
      "Identifying vehicle",
      "Checking available country records",
      "Retrieving historical mileage",
      "Checking accident records",
      "Preparing vehicle report",
    ]);
    expect(items[2]).toHaveAttribute("aria-current", "step");
  });

  it("shows an unavailable provider honestly with its message", () => {
    render(<SearchProgress search={search()} isPollError={false} />);
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.getByText("Provider did not respond within 30 s.")).toBeInTheDocument();
  });

  it("shows the connection notice while keeping steps", () => {
    render(<SearchProgress search={search()} isPollError />);
    expect(screen.getByRole("status")).toHaveTextContent("Connection lost — retrying…");
    expect(screen.getByText("Identifying vehicle")).toBeInTheDocument();
  });
});

describe("CandidatePicker", () => {
  const candidates = [
    {
      vehicle_id: "veh_grx130_a",
      make: "Toyota",
      model: "Mark X",
      year: 2012,
      engine_number_masked: "2GR-•••4821",
    },
    {
      vehicle_id: "veh_grx130_b",
      make: "Toyota",
      model: "Mark X",
      year: 2013,
      engine_number_masked: null,
    },
  ];
  it("renders candidates and confirms the clicked one", async () => {
    const onConfirm = vi.fn();
    render(<CandidatePicker candidates={candidates} onConfirm={onConfirm} pending={false} />);
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.getByText("2GR-•••4821")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button")[0]!);
    expect(onConfirm).toHaveBeenCalledWith("veh_grx130_a");
  });
  it("disables choices while pending", () => {
    render(<CandidatePicker candidates={candidates} onConfirm={vi.fn()} pending />);
    for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled();
  });
});

describe("SearchProgressView", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    router.push.mockReset();
    router.replace.mockReset();
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const newClient = () =>
    new QueryClient({
      defaultOptions: { queries: { retryDelay: 0 }, mutations: { retry: false } },
    });
  const renderView = (client = newClient()) => ({
    client,
    ...render(
      <QueryClientProvider client={client}>
        <SearchProgressView searchId="srch_1" />
      </QueryClientProvider>,
    ),
  });

  it("shows a skeleton before data arrives", () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { container } = renderView();
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
  });

  it("shows the not-found card on 404", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "not_found", message: "x" } }, 404));
    renderView();
    expect(
      await screen.findByRole("heading", { name: "We couldn't find this search" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Connection lost — retrying…")).not.toBeInTheDocument();
  });

  it("replaces to the report once when completed, even across re-renders", async () => {
    fetchMock.mockResolvedValue(json(search({ status: "completed", report_id: "ATK-1" })));
    const { client, rerender } = renderView();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/reports/ATK-1"));
    await client.refetchQueries();
    rerender(
      <QueryClientProvider client={client}>
        <SearchProgressView searchId="srch_1" />
      </QueryClientProvider>,
    );
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("treats completed without a report as a failed search", async () => {
    fetchMock.mockResolvedValue(json(search({ status: "completed", report_id: null })));
    renderView();
    expect(
      await screen.findByRole("heading", { name: "We couldn't complete this search" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("shows the not-found card, not the connection notice, when a poll 404s over stale data", async () => {
    fetchMock.mockResolvedValueOnce(json(search()));
    const { client } = renderView();
    expect(await screen.findByRole("heading", { name: /Checking/ })).toBeInTheDocument();
    fetchMock.mockResolvedValue(json({ error: { code: "not_found", message: "x" } }, 404));
    await client.refetchQueries();
    expect(
      await screen.findByRole("heading", { name: "We couldn't find this search" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Connection lost — retrying…")).not.toBeInTheDocument();
  });

  it("shows a status panel when the first load fails with a network error", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderView();
    const text = await screen.findByText("Connection lost — retrying…", {}, { timeout: 4000 });
    expect(text).toHaveAttribute("role", "status");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("renders the demo banner only for demo searches", async () => {
    fetchMock.mockResolvedValue(json(search({ is_demo: true })));
    const first = renderView();
    expect(await screen.findByRole("note")).toHaveTextContent("DEMO DATA");
    first.unmount();
    fetchMock.mockResolvedValue(json(search({ is_demo: false })));
    renderView();
    await screen.findByText("Identifying vehicle");
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("shows no_match copy and prefilled form", async () => {
    fetchMock.mockResolvedValue(json(search({ status: "no_match" })));
    renderView();
    expect(
      await screen.findByRole("heading", {
        name: "We couldn't identify this vehicle in connected sources",
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Chassis number or VIN")).toHaveValue("NZE161-7012345");
  });

  it("confirms a candidate and navigates to the new search", async () => {
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(
        url.endsWith("/confirm")
          ? json(search({ search_id: "srch_2" }))
          : json(
              search({
                status: "needs_confirmation",
                candidates: [
                  {
                    vehicle_id: "veh_grx130_a",
                    make: "Toyota",
                    model: "Mark X",
                    year: 2012,
                    engine_number_masked: "2GR-•••",
                  },
                ],
              }),
            ),
      ),
    );
    renderView();
    await userEvent.click(await screen.findByRole("button", { name: /Mark X/ }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/search/srch_2"));
  });

  it("retries a failed search with the same identifier", async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) =>
      Promise.resolve(
        init?.method === "POST"
          ? json({ search_id: "srch_9", status: "queued", is_demo: true }, 201)
          : json(search({ status: "failed" })),
      ),
    );
    renderView();
    expect(
      await screen.findByText(/If you added an engine or registration number, it is not kept/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/search/srch_9"));
    const post = fetchMock.mock.calls.find(
      ([, init]) => (init as RequestInit | undefined)?.method === "POST",
    )!;
    expect(JSON.parse(String((post[1] as RequestInit).body))).toEqual({
      identifier: search({}).identifier,
    });
  });
});
