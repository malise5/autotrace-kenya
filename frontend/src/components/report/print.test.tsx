import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FullReport, VerificationResult as Verification } from "@/lib/api/schemas";
import { getReportFixture, SAMPLE_REPORT_ID } from "@/lib/demo/scenarios";
import { toPreview } from "@/lib/demo/project";
import { PREVIEW_PRICE } from "@/lib/pricing";
import { PrintReport } from "./PrintReport";
import { ReportDownloadButton } from "./ReportDownloadButton";
import { ReportQrCode } from "./ReportQrCode";
import { SECTION_TITLES } from "./section-status";
import { VerificationResult } from "./VerificationResult";

const incomingHeaders = vi.hoisted(() => ({ cookie: null as string | null }));
vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers(incomingHeaders.cookie ? { cookie: incomingHeaders.cookie } : {}),
}));

function fixture(id: string): FullReport {
  const report = getReportFixture(id);
  if (!report) throw new Error(`missing fixture ${id}`);
  return report;
}

const sample = fixture(SAMPLE_REPORT_ID);
const insufficient = fixture("ATK-2BCX-7M5J");
const medium = fixture("ATK-9VHN-4T6R");

const ANOMALY_SENTENCE =
  "Potential odometer inconsistency detected. A historical reading is higher than a later reading.";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const notFoundBody = { error: { code: "not_found", message: "Report not found." } };

describe("PrintReport", () => {
  it("prints the sample report with its ID, QR code, anomaly sentence, demo marking and every section", () => {
    const { container } = render(<PrintReport report={sample} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Vehicle History Report" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(SAMPLE_REPORT_ID).length).toBeGreaterThan(0);
    expect(container.querySelector("[data-qr] svg")).not.toBeNull();
    expect(screen.getAllByText(ANOMALY_SENTENCE, { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/DEMO/).length).toBeGreaterThan(0);
    for (const title of Object.values(SECTION_TITLES)) {
      expect(screen.getByRole("heading", { level: 2, name: title })).toBeInTheDocument();
    }
  });

  it("puts the verdict, its reasons and the physical checks on the first page", () => {
    render(<PrintReport report={sample} />);
    const risk = screen.getByRole("region", { name: "Risk assessment" });
    expect(within(risk).getByText("High risk")).toBeInTheDocument();
    expect(within(risk).getByText(sample.risk.headline)).toBeInTheDocument();
    for (const check of sample.risk.physical_checks)
      expect(within(risk).getByText(check.text)).toBeInTheDocument();
    expect(
      within(risk).getByRole("heading", { name: "Before you pay a deposit" }),
    ).toBeInTheDocument();
  });

  it("draws the mileage sparkline with the readings table as the source of truth", () => {
    const { container } = render(<PrintReport report={sample} />);
    const mileage = screen.getByRole("region", { name: "Mileage" });
    expect(within(mileage).getByRole("img", { name: /Mileage readings from/ })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-anomaly-point]")).toHaveLength(2);
    expect(within(mileage).getAllByRole("row")).toHaveLength(sample.mileage.readings.length + 1);
  });

  it("shows a static damage diagram named per zone", () => {
    render(<PrintReport report={sample} />);
    const accidents = screen.getByRole("region", { name: "Accidents" });
    expect(within(accidents).getByRole("img", { name: /Front: severe/ })).toBeInTheDocument();
    expect(within(accidents).queryAllByRole("button")).toHaveLength(0);
  });

  it("says the same things as the screen for an insufficient-data report", () => {
    render(<PrintReport report={insufficient} />);
    expect(screen.getByText("Ownership records were not shared")).toBeInTheDocument();
    const summary = screen.getByRole("region", { name: "Records at a glance" });
    expect(within(summary).getByText("Ownership changes").previousElementSibling).toHaveTextContent(
      "Not available",
    );
    expect(
      screen.getByText(
        "Previous owners' personal details are not shown. Kenyan data protection law requires a lawful basis to disclose them.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("No historical records available from this source.").length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Limitations of this report" })).toBeInTheDocument();
    expect(
      screen.getByText(/Insufficient data means connected sources hold too few/),
    ).toBeInTheDocument();
  });

  it("names unavailable sources and words service gaps as an absence of records", () => {
    const sources = insufficient.sources.map((s, i) =>
      i === 0 ? { ...s, state: "unavailable" as const } : s,
    );
    const { unmount } = render(<PrintReport report={{ ...insufficient, sources }} />);
    expect(
      screen.getAllByText("Not checked: DEMO Auction Records Japan did not respond.").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("Records this source may hold are not included in this report."),
    ).toBeInTheDocument();
    unmount();

    render(<PrintReport report={medium} />);
    expect(
      screen.getByText(/This does not mean the vehicle was not serviced\./),
    ).toBeInTheDocument();
  });

  it("carries no demo marking for a real report", () => {
    render(<PrintReport report={{ ...sample, is_demo: false }} />);
    expect(screen.queryByText(/DEMO DATA/)).toBeNull();
  });
});

describe("ReportQrCode", () => {
  it("encodes the public verification URL and prints it beneath the code", () => {
    const { container } = render(<ReportQrCode reportId="ATK-SMPL-0001" />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "96");
    expect(screen.getByText("http://localhost:3000/verify/ATK-SMPL-0001")).toBeInTheDocument();
  });
});

describe("ReportDownloadButton", () => {
  it("is absent for a preview", () => {
    const { container } = render(
      <ReportDownloadButton reportId="ATK-7Q4M-2X9D" access="preview" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("opens the print view in a new tab for a full report", () => {
    render(<ReportDownloadButton reportId="ATK-SMPL-0001" access="full" />);
    const link = screen.getByRole("link", { name: /Download PDF/ });
    expect(link).toHaveAttribute("href", "/reports/ATK-SMPL-0001/print?autoprint=1");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });
});

const verification: Verification = {
  report_id: "ATK-SMPL-0001",
  identifier_masked: "NZE161-70•••45",
  make: "Toyota",
  model: "Fielder",
  year: 2017,
  generated_at: "2026-11-20T09:15:00Z",
  status: "valid",
  is_demo: true,
};

describe("VerificationResult", () => {
  it("confirms a valid report with its details and the demo note", () => {
    render(<VerificationResult result={verification} />);
    expect(screen.getByText("This report was issued by AutoTrace.")).toBeInTheDocument();
    expect(screen.getByText("NZE161-70•••45")).toHaveClass("font-mono");
    expect(screen.getByText("Toyota Fielder 2017")).toBeInTheDocument();
    expect(
      screen.getByText("This is a demo report. Demo reports are not issued for real vehicles."),
    ).toBeInTheDocument();
  });

  it("flags a superseded report", () => {
    render(
      <VerificationResult result={{ ...verification, status: "superseded", is_demo: false }} />,
    );
    expect(screen.getByText("A newer report exists for this vehicle")).toBeInTheDocument();
    expect(screen.queryByText(/This is a demo report/)).toBeNull();
  });

  it("shows a revoked report with a label as well as colour", () => {
    render(<VerificationResult result={{ ...verification, status: "revoked" }} />);
    expect(screen.getByText("Revoked")).toHaveClass("text-critical");
  });
});

describe("server pages", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    incomingHeaders.cookie = null;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("verify page shows the unknown-ID message on a 404", async () => {
    fetchMock.mockResolvedValue(jsonResponse(notFoundBody, 404));
    const { default: VerifyPage } = await import("@/app/verify/[reportId]/page");
    render(await VerifyPage({ params: Promise.resolve({ reportId: "ATK-NOPE-0000" }) }));
    expect(
      screen.getByText("No AutoTrace report has this ID. Check the code and try again."),
    ).toBeInTheDocument();
  });

  it("verify page offers a retry when the server cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const { default: VerifyPage } = await import("@/app/verify/[reportId]/page");
    render(await VerifyPage({ params: Promise.resolve({ reportId: "ATK-SMPL-0001" }) }));
    expect(screen.getByRole("link", { name: "Try again" })).toHaveAttribute(
      "href",
      "/verify/ATK-SMPL-0001",
    );
  });

  it("print page asks for an unlock on a preview and forwards the visitor's cookie", async () => {
    incomingHeaders.cookie = "atk_demo_unlocked=ATK-0000-0000";
    fetchMock.mockResolvedValue(jsonResponse(toPreview(fixture("ATK-7Q4M-2X9D"), PREVIEW_PRICE)));
    const { default: PrintPage } = await import("@/app/reports/[reportId]/print/page");
    render(
      await PrintPage({
        params: Promise.resolve({ reportId: "ATK-7Q4M-2X9D" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getByText("Unlock the full report to download the PDF.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to the report/ })).toHaveAttribute(
      "href",
      "/reports/ATK-7Q4M-2X9D",
    );
    const init = fetchMock.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).get("cookie")).toBe("atk_demo_unlocked=ATK-0000-0000");
  });

  it("print page shows the not-found message for an unknown report", async () => {
    fetchMock.mockResolvedValue(jsonResponse(notFoundBody, 404));
    const { default: PrintPage } = await import("@/app/reports/[reportId]/print/page");
    render(
      await PrintPage({
        params: Promise.resolve({ reportId: "ATK-NOPE-0000" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(
      screen.getByRole("heading", { name: "We couldn't find this report" }),
    ).toBeInTheDocument();
  });
});
