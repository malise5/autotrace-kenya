import { Gauge } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FullReport, PreviewReport } from "@/lib/api/schemas";
import { toPreview } from "@/lib/demo/project";
import { getReportFixture } from "@/lib/demo/scenarios";
import { PREVIEW_PRICE } from "@/lib/pricing";
import { LockedSectionCard, type CountUnit } from "./LockedSectionCard";
import { sectionHeadingId } from "./ReportSection";
import { ReportPageView } from "./ReportPageView";
import { ReportView } from "./ReportView";
import { UnlockPanel } from "./UnlockPanel";

const toast = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

const high = getReportFixture("ATK-7Q4M-2X9D") as FullReport;
const preview: PreviewReport = toPreview(high, PREVIEW_PRICE);

function wrap(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.unstubAllGlobals();
  toast.success.mockClear();
});

describe("LockedSectionCard", () => {
  it.each([
    [3, "3 records found"],
    [1, "1 record found"],
    [0, "No records found in connected sources"],
    [null, "Not available"],
    [undefined, "Included in the full report"],
  ])("count %s reads %s", (count, line) => {
    render(
      <ul>
        <LockedSectionCard title="Mileage" count={count} icon={Gauge} />
      </ul>,
    );
    expect(screen.getByText(line)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("LockedSectionCard units", () => {
  const countries: CountUnit = { one: "country with records", many: "countries with records" };
  it.each([
    [1, "1 country with records"],
    [2, "2 countries with records"],
    [0, "No records found in connected sources"],
  ])("count %s reads %s", (count, line) => {
    render(
      <ul>
        <LockedSectionCard title="Countries" count={count} unit={countries} icon={Gauge} />
      </ul>,
    );
    expect(screen.getByText(line)).toBeInTheDocument();
  });
});

describe("UnlockPanel", () => {
  it("shows price, placeholder label, no-charge line and demo small print", () => {
    render(<UnlockPanel price={PREVIEW_PRICE} onUnlock={vi.fn()} pending={false} />);
    expect(screen.getByText("KES 1,500")).toBeInTheDocument();
    expect(screen.getByText("Placeholder pricing")).toBeInTheDocument();
    expect(
      screen.getByText("Free preview. You are only charged when records are found."),
    ).toBeInTheDocument();
    expect(screen.getByText(/no payment is taken/)).toBeInTheDocument();
  });

  it("omits the placeholder label for a real price", () => {
    render(
      <UnlockPanel
        price={{ ...PREVIEW_PRICE, is_placeholder: false }}
        onUnlock={vi.fn()}
        pending={false}
      />,
    );
    expect(screen.queryByText("Placeholder pricing")).toBeNull();
  });

  it("is busy and disabled while pending", () => {
    render(<UnlockPanel price={PREVIEW_PRICE} onUnlock={vi.fn()} pending />);
    const button = screen.getByRole("button", { name: "Unlock full report" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });
});

describe("preview report", () => {
  it("renders locked cards with summary counts and no risk badge", () => {
    wrap(<ReportView report={preview} />);
    expect(screen.queryByText("High risk")).toBeNull();
    const locked = screen.getByRole("heading", { name: "In the full report" }).closest("section")!;
    const titles = within(locked)
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(titles).toEqual([
      "Countries",
      "Mileage",
      "Accidents",
      "Ownership",
      "Service history",
      "Import & export",
    ]);
    expect(within(locked).getByText("Included in the full report")).toBeInTheDocument();
    const card = (title: string) =>
      within(locked).getByRole("heading", { name: title }).parentElement!;
    const { countries_with_records, ownership_changes } = preview.summary;
    expect(
      within(card("Countries")).getByText(`${countries_with_records} countries with records`),
    ).toBeInTheDocument();
    expect(
      within(card("Ownership")).getByText(`${ownership_changes} ownership changes recorded`),
    ).toBeInTheDocument();
    const { accidents, mileage_observations } = preview.summary;
    expect(accidents).toBe(1);
    expect(mileage_observations).toBeGreaterThan(1);
    const accidentsCard = within(locked).getByRole("heading", { name: "Accidents" }).parentElement!;
    expect(within(accidentsCard).getByText("1 record found")).toBeInTheDocument();
    const mileageCard = within(locked).getByRole("heading", { name: "Mileage" }).parentElement!;
    expect(
      within(mileageCard).getByText(`${mileage_observations} records found`),
    ).toBeInTheDocument();
    const sources = screen.getByRole("heading", { name: "Sources checked" }).closest("section")!;
    expect(within(sources).getAllByText(/^DEMO /).length).toBe(preview.sources.length);
  });

  it("shows an ownership count the source did not share as not available, not as included", () => {
    wrap(
      <ReportView
        report={{ ...preview, summary: { ...preview.summary, ownership_changes: null } }}
      />,
    );
    const locked = screen.getByRole("heading", { name: "In the full report" }).closest("section")!;
    const card = (title: string) =>
      within(locked).getByRole("heading", { name: title }).parentElement!;
    expect(within(card("Ownership")).getByText("Not available")).toBeInTheDocument();
    expect(
      within(card("Import & export")).getByText("Included in the full report"),
    ).toBeInTheDocument();
    const summary = screen
      .getByRole("heading", { name: "Records at a glance" })
      .closest("section")!;
    expect(within(summary).getByText("Not available")).toBeInTheDocument();
  });

  it("renders no unlock panel when price is null", () => {
    wrap(<ReportView report={{ ...preview, price: null }} />);
    expect(screen.queryByRole("button", { name: "Unlock full report" })).toBeNull();
  });

  it("unlocks in place: toast, risk panel, focus on its heading", async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      Promise.resolve(init?.method === "POST" ? json(high) : json(preview)),
    );
    vi.stubGlobal("fetch", fetchMock);
    wrap(<ReportPageView reportId={preview.report_id} />);
    await userEvent.click(await screen.findByRole("button", { name: "Unlock full report" }));
    expect(await screen.findByText("High risk")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Demo unlock — no payment was taken.");
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/unlock"))).toBe(true);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Risk assessment" })).toHaveFocus(),
    );
    expect(screen.queryByRole("button", { name: "Unlock full report" })).toBeNull();
  });

  it("shows an inline error and stays a preview when unlock fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) =>
        Promise.resolve(
          init?.method === "POST"
            ? json({ error: { code: "server_error", message: "x" } }, 500)
            : json(preview),
        ),
      ),
    );
    wrap(<ReportPageView reportId={preview.report_id} />);
    await userEvent.click(await screen.findByRole("button", { name: "Unlock full report" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't unlock this report. Please try again.",
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.queryByText("High risk")).toBeNull();
  });

  it("focuses main when the risk heading cannot be found after unlock", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) =>
        Promise.resolve(init?.method === "POST" ? json(high) : json(preview)),
      ),
    );
    const original = document.getElementById.bind(document);
    vi.spyOn(document, "getElementById").mockImplementation((id) =>
      id === sectionHeadingId("risk") ? null : original(id),
    );
    wrap(
      <main id="main" tabIndex={-1}>
        <ReportPageView reportId={preview.report_id} />
      </main>,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Unlock full report" }));
    await screen.findByText("High risk");
    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
  });

  it("sends one unlock request for rapid double clicks", async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      init?.method === "POST"
        ? new Promise<Response>((resolve) => setTimeout(() => resolve(json(high)), 50))
        : Promise.resolve(json(preview)),
    );
    vi.stubGlobal("fetch", fetchMock);
    wrap(<ReportPageView reportId={preview.report_id} />);
    const button = await screen.findByRole("button", { name: "Unlock full report" });
    await userEvent.dblClick(button);
    await screen.findByText("High risk");
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(1);
  });
});
