import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FullReport, PreviewReport } from "@/lib/api/schemas";
import { toPreview } from "@/lib/demo/project";
import { getReportFixture } from "@/lib/demo/scenarios";
import { PREVIEW_PRICE } from "@/lib/pricing";
import { EvidenceProvider } from "./EvidenceDrawer";
import { ReportPageView } from "./ReportPageView";
import { ReportView } from "./ReportView";
import { RiskSummaryPanel } from "./RiskSummaryPanel";
import { SourceButton } from "./SourceButton";
import { VehicleOverviewCard } from "./VehicleOverviewCard";
import { VehicleReportSkeleton } from "./VehicleReportSkeleton";
import { VehicleSummaryCards } from "./VehicleSummaryCards";

const toast = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

function fixture(id: string): FullReport {
  const report = getReportFixture(id);
  if (!report) throw new Error(`missing fixture ${id}`);
  return report;
}

const high = fixture("ATK-7Q4M-2X9D");
const low = fixture("ATK-3LWD-8K2P");
const insufficient = fixture("ATK-2BCX-7M5J");
const medium = fixture("ATK-9VHN-4T6R");

const LOW_CAVEAT =
  "Low risk means no concerning records were found in connected sources. It is not a guarantee of condition — have the vehicle physically inspected.";

function wrap(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <EvidenceProvider>{ui}</EvidenceProvider>
    </QueryClientProvider>,
  );
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  toast.mockClear();
  toast.error.mockClear();
});

describe("RiskSummaryPanel", () => {
  it("links each serious finding to its section", () => {
    wrap(<RiskSummaryPanel risk={high.risk} />);
    const findings = screen.getByRole("list", { name: "Key findings" });
    const hrefs = within(findings)
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["#mileage", "#accidents"]);
    expect(screen.getByText("High risk")).toBeInTheDocument();
    expect(screen.getByText(high.risk.headline)).toBeInTheDocument();
  });

  it("labels severity with text, not only colour", () => {
    wrap(<RiskSummaryPanel risk={high.risk} />);
    const findings = screen.getByRole("list", { name: "Key findings" });
    expect(within(findings).getAllByText("Serious")).toHaveLength(2);
  });

  it("moves focus to the section heading when a reason link is followed", async () => {
    render(
      <>
        <RiskSummaryPanel risk={high.risk} />
        <section id="mileage" aria-labelledby="mileage-heading">
          <h2 id="mileage-heading" tabIndex={-1}>
            Mileage
          </h2>
        </section>
      </>,
    );
    Element.prototype.scrollIntoView = vi.fn();
    const findings = screen.getByRole("list", { name: "Key findings" });
    await userEvent.click(within(findings).getAllByRole("link")[0]!);
    expect(screen.getByRole("heading", { name: "Mileage" })).toHaveFocus();
  });

  it("shows the exact Low risk caveat", () => {
    wrap(<RiskSummaryPanel risk={low.risk} />);
    expect(screen.getByText(LOW_CAVEAT)).toBeInTheDocument();
  });

  it("explains insufficient data is not a clean bill of health", () => {
    wrap(<RiskSummaryPanel risk={insufficient.risk} />);
    expect(screen.getByText("Insufficient data")).toBeInTheDocument();
    expect(screen.getByText(/not a clean bill of health/)).toBeInTheDocument();
    expect(screen.queryByText(LOW_CAVEAT)).toBeNull();
  });

  it("renders the deposit checklist as labelled, local checkboxes", async () => {
    wrap(<RiskSummaryPanel risk={high.risk} />);
    expect(screen.getByRole("heading", { name: "Before you pay a deposit" })).toBeInTheDocument();
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(high.risk.physical_checks.length);
    const first = screen.getByRole("checkbox", { name: high.risk.physical_checks[0]!.text });
    await userEvent.click(first);
    expect(first).toBeChecked();
    expect(screen.getByText(`1 of ${boxes.length} checked`)).toBeInTheDocument();
  });
});

describe("Evidence drawer", () => {
  const auctionReading = high.mileage.readings.find(
    (r) => r.source.organization === "DEMO Auction Records Japan",
  )!;

  it("opens from SourceButton and shows every SourceRef field", async () => {
    wrap(<SourceButton source={auctionReading.source} />);
    await userEvent.click(screen.getByRole("button", { name: /source/i }));
    const dialog = await screen.findByRole("dialog");
    const { source } = auctionReading;
    expect(within(dialog).getByText("DEMO Auction Records Japan")).toBeInTheDocument();
    expect(within(dialog).getByText("30 Jan 2023")).toBeInTheDocument();
    expect(within(dialog).getByText("4 Dec 2026, 10:59 EAT")).toBeInTheDocument();
    expect(within(dialog).getByText(source.source_reference)).toBeInTheDocument();
    expect(within(dialog).getByText("Verified")).toBeInTheDocument();
    expect(within(dialog).getByText(/checked against the source/)).toBeInTheDocument();
    expect(within(dialog).getByText(/DEMO source/)).toBeInTheDocument();
  });

  it("returns focus to the button that opened it when closed with Escape", async () => {
    wrap(<SourceButton source={auctionReading.source} />);
    const button = screen.getByRole("button", { name: /source/i });
    await userEvent.click(button);
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(button).toHaveFocus();
  });

  it("renders each document as a real new-tab link to its short-lived URL", async () => {
    const accident = high.accidents[0]!;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const id = /evidence\/([^/]+)\/url/.exec(String(input))?.[1] ?? "x";
      return Promise.resolve(
        jsonResponse({ url: `/demo-evidence/${id}.svg`, expires_at: "2099-01-01T00:00:00Z" }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    wrap(<SourceButton source={accident.source} documents={accident.documents} />);
    await userEvent.click(screen.getByRole("button", { name: /source/i }));
    const dialog = await screen.findByRole("dialog");
    for (const doc of accident.documents) {
      expect(within(dialog).getByText(doc.title)).toBeInTheDocument();
      const link = await within(dialog).findByRole("link", { name: `Open document: ${doc.title}` });
      expect(link).toHaveAttribute("href", `/demo-evidence/${doc.id}.svg`);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  it("shows a per-document error with retry", async () => {
    const accident = high.accidents[0]!;
    const [failing, working] = accident.documents;
    let failures = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        if (String(input).includes(failing!.id) && failures++ === 0) {
          return Promise.resolve(jsonResponse({ error: { code: "x", message: "nope" } }, 500));
        }
        return Promise.resolve(
          jsonResponse({ url: "/demo-evidence/ok.svg", expires_at: "2099-01-01T00:00:00Z" }),
        );
      }),
    );
    wrap(<SourceButton source={accident.source} documents={accident.documents} />);
    await userEvent.click(screen.getByRole("button", { name: /source/i }));
    const dialog = await screen.findByRole("dialog");

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /couldn.t open this document/i,
    );
    expect(within(dialog).getAllByRole("alert")).toHaveLength(1);
    expect(
      await within(dialog).findByRole("link", { name: `Open document: ${working!.title}` }),
    ).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", { name: `Retry loading document: ${failing!.title}` }),
    );
    expect(
      await within(dialog).findByRole("link", { name: `Open document: ${failing!.title}` }),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole("alert")).toBeNull();
  });
});

describe("VehicleOverviewCard", () => {
  it("shows identity, spec chips and copies the chassis number", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    wrap(
      <VehicleOverviewCard
        vehicle={high.vehicle}
        reportId={high.report_id}
        generatedAt={high.generated_at}
        isDemo
      />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Toyota Fielder 2017" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1.5 L")).toBeInTheDocument();
    expect(screen.getByText("CVT")).toBeInTheDocument();
    expect(screen.getByText("Japan")).toBeInTheDocument();
    expect(screen.getByText("ATK-7Q4M-2X9D")).toBeInTheDocument();
    expect(screen.getByText("Illustration")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Copy chassis number" }));
    expect(writeText).toHaveBeenCalledWith("NZE161-7012345");
    expect(toast).toHaveBeenCalledWith("Copied");
  });

  it("shows a single VIN row when the VIN is the identifier", () => {
    wrap(
      <VehicleOverviewCard
        vehicle={medium.vehicle}
        reportId={medium.report_id}
        generatedAt={medium.generated_at}
        isDemo
      />,
    );
    expect(screen.getByRole("button", { name: "Copy VIN" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copy chassis number" })).toBeNull();
  });

  it("falls back to the identifier when make and model are unknown", () => {
    wrap(
      <VehicleOverviewCard
        vehicle={{ ...high.vehicle, make: "", model: "", year: null }}
        reportId={high.report_id}
        generatedAt={high.generated_at}
        isDemo
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "NZE161-7012345" })).toBeInTheDocument();
  });

  it("hides chips whose value is missing", () => {
    wrap(
      <VehicleOverviewCard
        vehicle={{ ...high.vehicle, transmission: null, engine_capacity_cc: null }}
        reportId={high.report_id}
        generatedAt={high.generated_at}
        isDemo={false}
      />,
    );
    expect(screen.queryByText("CVT")).toBeNull();
    expect(screen.queryByText("1.5 L")).toBeNull();
  });
});

describe("VehicleSummaryCards", () => {
  it("shows six labelled counts", () => {
    wrap(<VehicleSummaryCards summary={high.summary} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(6);
    expect(items.map((li) => li.textContent)).toEqual([
      "5Mileage readings",
      "1Accident records",
      "2Ownership changes",
      "3Service records",
      "2Countries with records",
      "8Verified records",
    ]);
  });

  it("shows a null ownership count as not available", () => {
    expect(insufficient.summary.ownership_changes).toBeNull();
    wrap(<VehicleSummaryCards summary={insufficient.summary} />);
    expect(screen.getAllByRole("listitem")[2]).toHaveTextContent("Not availableOwnership changes");
  });

  it("shows zero counts as none found rather than a bold 0", () => {
    wrap(<VehicleSummaryCards summary={insufficient.summary} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("None foundMileage readings");
    expect(items[1]).toHaveTextContent("None foundAccident records");
    expect(screen.queryByText("0")).toBeNull();
  });
});

describe("ReportView", () => {
  it("renders the full report with demo banner, risk verdict and section navigation", () => {
    wrap(<ReportView report={high} />);
    expect(screen.getByText(/DEMO DATA/)).toBeInTheDocument();
    expect(screen.getAllByText("High risk").length).toBeGreaterThan(0);
    const navs = screen.getAllByRole("navigation", { name: "Report sections" });
    expect(navs.length).toBeGreaterThan(0);
    const links = within(navs[0]!).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "#overview",
      "#risk",
      "#countries",
      "#mileage",
      "#accidents",
      "#ownership",
      "#service",
      "#import_export",
      "#sources",
    ]);
    expect(within(navs[0]!).getAllByText(/Serious findings/).length).toBeGreaterThan(0);
    // Registered sections render with their heading and description.
    expect(screen.getByRole("heading", { level: 2, name: "Countries" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Mileage" })).toBeInTheDocument();
    expect(
      screen.getByText("Odometer readings from connected sources, checked for inconsistencies."),
    ).toBeInTheDocument();
  });

  it("renders a preview without a risk badge", () => {
    const preview: PreviewReport = toPreview(high, PREVIEW_PRICE);
    wrap(<ReportView report={preview} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Toyota Fielder 2017" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("High risk")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Before you pay a deposit" })).toBeNull();
    expect(screen.getByText("Mileage readings")).toBeInTheDocument();
  });
});

describe("ReportPageView", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("shows a designed not-found card on 404", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ error: { code: "not_found", message: "Report not found." } }, 404),
        ),
    );
    wrap(<ReportPageView reportId="ATK-NOPE-0000" />);
    expect(
      await screen.findByRole("heading", { name: "We couldn't find this report" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /new search/i })).toHaveAttribute("href", "/#search");
  });

  it("shows a retry card on other errors and recovers", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: { code: "server_error", message: "x" } }, 500))
      .mockResolvedValue(jsonResponse(high));
    vi.stubGlobal("fetch", fetchMock);
    wrap(<ReportPageView reportId={high.report_id} />);
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Toyota Fielder 2017" }),
    ).toBeInTheDocument();
  });
});

describe("VehicleReportSkeleton", () => {
  it("is marked busy", () => {
    const { container } = render(<VehicleReportSkeleton />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });
});
