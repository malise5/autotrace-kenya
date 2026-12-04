import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import type { FullReport } from "@/lib/api/schemas";
import { getReportFixture, REPORT_FIXTURES } from "@/lib/demo/scenarios";
import { AccidentDamageDiagram } from "./AccidentDamageDiagram";
import { AccidentHistoryTimeline } from "./AccidentHistoryTimeline";
import { DataSourceCard } from "./DataSourceCard";
import { DataSourcesSection } from "./DataSourcesSection";
import { EvidenceProvider } from "./EvidenceDrawer";
import { ImportHistoryTimeline } from "./ImportHistoryTimeline";
import { LimitationsSection } from "./LimitationsSection";
import { OwnershipTimeline } from "./OwnershipTimeline";
import { REPORT_SECTIONS, ReportView } from "./ReportView";
import { ServiceHistoryTable } from "./ServiceHistoryTable";

function fixture(id: string): FullReport {
  const report = getReportFixture(id);
  if (!report) throw new Error(`missing fixture ${id}`);
  return report;
}

const high = fixture("ATK-7Q4M-2X9D");
const medium = fixture("ATK-9VHN-4T6R");
const low = fixture("ATK-3LWD-8K2P");
const insufficient = fixture("ATK-2BCX-7M5J");

const DPA_NOTE =
  "Previous owners' personal details are not shown. Kenyan data protection law requires a lawful basis to disclose them.";
const SERVICE_GAP_CAVEAT = "This does not mean the vehicle was not serviced.";

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <EvidenceProvider>{ui}</EvidenceProvider>
    </QueryClientProvider>,
  );
}

describe("AccidentDamageDiagram", () => {
  it("labels every zone with its recorded severity or the absence of a record", () => {
    wrap(<AccidentDamageDiagram zones={high.accidents[0]!.zones} />);
    expect(screen.getByRole("button", { name: "Front: severe" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Left: moderate" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rear: no recorded damage" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Undercarriage: no recorded damage" }),
    ).toBeInTheDocument();
  });

  it("reports selection and toggles it off on a second press", async () => {
    const user = userEvent.setup();
    const calls: (string | null)[] = [];
    const { rerender } = wrap(
      <AccidentDamageDiagram zones={high.accidents[0]!.zones} onSelect={(z) => calls.push(z)} />,
    );
    await user.click(screen.getByRole("button", { name: "Front: severe" }));
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <EvidenceProvider>
          <AccidentDamageDiagram
            zones={high.accidents[0]!.zones}
            selectedZone="front"
            onSelect={(z) => calls.push(z)}
          />
        </EvidenceProvider>
      </QueryClientProvider>,
    );
    const front = screen.getByRole("button", { name: "Front: severe" });
    expect(front).toHaveAttribute("aria-pressed", "true");
    front.focus();
    await user.keyboard("{Enter}");
    expect(calls).toEqual(["front", null]);
  });
});

describe("AccidentHistoryTimeline", () => {
  it("filters the cards to the accidents that touched the selected zone", async () => {
    const user = userEvent.setup();
    const accidents = [...high.accidents, ...medium.accidents];
    wrap(<AccidentHistoryTimeline accidents={accidents} />);
    expect(screen.getAllByRole("article")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Front: severe" }));
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(1);
    expect(cards[0]).toHaveTextContent("2022");
    expect(cards[0]).toHaveTextContent("Front collision");

    await user.click(screen.getByRole("button", { name: "Rear: minor" }));
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("article")).toHaveTextContent("Rear bodywork repair");

    await user.click(screen.getByRole("button", { name: "Show all accidents" }));
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("lists accidents newest first", () => {
    wrap(<AccidentHistoryTimeline accidents={[...medium.accidents, ...high.accidents]} />);
    const cards = screen.getAllByRole("article");
    expect(cards[0]).toHaveTextContent("Front collision");
    expect(cards[1]).toHaveTextContent("Rear bodywork repair");
  });

  it("states the recorded facts of the high-risk accident plainly", () => {
    wrap(<AccidentHistoryTimeline accidents={high.accidents} />);
    const card = screen.getByRole("article");
    expect(within(card).getByText("Structural damage recorded")).toBeInTheDocument();
    expect(within(card).getByText("Structural damage: Yes")).toBeInTheDocument();
    expect(within(card).getByText("Airbags deployed: No")).toBeInTheDocument();
    expect(within(card).getByText("Recorded accident evidence")).toBeInTheDocument();
    expect(within(card).getByText("Severe")).toBeInTheDocument();
    expect(within(card).getByText("Japan")).toBeInTheDocument();
    expect(within(card).getByText("Verified")).toBeInTheDocument();
    expect(
      within(card).getByRole("button", {
        name: "View source for the 3 Sep 2022 front collision record",
      }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", {
        name: "View documents, including Front damage illustration (3 Sep 2022)",
      }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("list", {
        name: "Documents for the 3 Sep 2022 front collision record",
      }),
    ).toBeInTheDocument();
  });

  it("opens the evidence drawer with the documents from a thumbnail", async () => {
    const user = userEvent.setup();
    wrap(<AccidentHistoryTimeline accidents={high.accidents} />);
    await user.click(
      screen.getByRole("button", {
        name: "View documents, including Front damage illustration (3 Sep 2022)",
      }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("DEMO Japan Accident Records")).toBeInTheDocument();
    expect(within(dialog).getByText("Front damage illustration (3 Sep 2022)")).toBeInTheDocument();
  });

  it("labels the medium accident as a physical inspection finding with unknown airbag status", () => {
    wrap(<AccidentHistoryTimeline accidents={medium.accidents} />);
    const card = screen.getByRole("article");
    expect(within(card).getByText("Physical inspection finding")).toBeInTheDocument();
    expect(within(card).getByText("Structural damage: No")).toBeInTheDocument();
    expect(within(card).getByText("Airbags deployed: Not recorded")).toBeInTheDocument();
    expect(within(card).queryByText("Structural damage recorded")).toBeNull();
  });

  it("renders NoDataState with the unavailable providers when there are no accidents", () => {
    wrap(<AccidentHistoryTimeline accidents={[]} unavailableProviders={["DEMO X"]} />);
    expect(screen.getByText("No accident records found in connected sources")).toBeInTheDocument();
    expect(
      screen.getByText("No historical records available from this source."),
    ).toBeInTheDocument();
    expect(screen.getByText("Not checked: DEMO X did not respond.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Front/ })).toBeNull();
  });
});

describe("OwnershipTimeline", () => {
  it("shows only the count and the data protection note for counts_only access", () => {
    const { container } = wrap(<OwnershipTimeline ownership={high.ownership} />);
    expect(screen.getByText("2 recorded ownership changes")).toBeInTheDocument();
    expect(screen.getByText(DPA_NOTE)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/name:/i);
  });

  it("renders a dated timeline of events for full access", () => {
    wrap(<OwnershipTimeline ownership={medium.ownership} />);
    expect(screen.getByText("2 recorded ownership changes")).toBeInTheDocument();
    const items = within(screen.getByRole("list", { name: "Ownership events" })).getAllByRole(
      "listitem",
    );
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent("First registration");
    expect(items[0]).toHaveTextContent("18 Mar 2016");
    expect(items[0]).toHaveTextContent("United Kingdom");
    expect(items[3]).toHaveTextContent("Kenya");
    expect(
      screen.getByRole("button", { name: "View source for the ownership transfer on 24 Sep 2018" }),
    ).toBeInTheDocument();
  });

  it("explains withheld ownership instead of showing an empty state when access is not authorized", () => {
    wrap(
      <OwnershipTimeline ownership={insufficient.ownership} unavailableProviders={["DEMO X"]} />,
    );
    expect(
      screen.getByRole("heading", { name: "Ownership records were not shared" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The source that holds ownership records did not authorise sharing them for this report. This says nothing about how many owners the vehicle has had.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText(DPA_NOTE)).toHaveLength(1);
    expect(screen.queryByText("No historical records available from this source.")).toBeNull();
    expect(screen.queryByText(/Not checked/)).toBeNull();
    expect(screen.queryByText(/recorded ownership change/)).toBeNull();
    expect(screen.queryByRole("list", { name: "Ownership events" })).toBeNull();
  });
});

describe("OwnershipTimeline empty", () => {
  it("keeps NoDataState when access is granted but there are no records", () => {
    wrap(<OwnershipTimeline ownership={{ access: "full", change_count: null, events: [] }} />);
    expect(
      screen.getByText("No historical records available from this source."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Ownership records were not shared" })).toBeNull();
  });
});

describe("ServiceHistoryTable", () => {
  it("inserts the 26-month gap as a dashed row in date order, worded as missing records", () => {
    wrap(<ServiceHistoryTable service={medium.service} />);
    const table = screen.getByRole("table", { name: "Service records" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(5);
    expect(rows[3]).toHaveTextContent(
      "No service records found for 26 months (2 Mar 2019 – 11 May 2021). This does not mean the vehicle was not serviced.",
    );
    expect(rows[3]).toHaveAttribute("data-gap", "true");
    expect(rows[2]).toHaveTextContent("2 Mar 2019");
    expect(rows[4]).toHaveTextContent("11 May 2021");
    expect(screen.getByText(/26 months/)).toHaveTextContent(SERVICE_GAP_CAVEAT);
  });

  it("shows every column, mileage and an unknown mileage", () => {
    wrap(<ServiceHistoryTable service={low.service} />);
    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual([
      "Date",
      "Mileage",
      "Provider",
      "Country",
      "Category",
      "Parts replaced",
      "Documents",
      "Source",
    ]);
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("8,900 km");
    expect(rows[1]).toHaveTextContent("Not recorded");
    expect(rows[1]).toHaveTextContent("Not yet verified with its source");
    expect(rows[0]).toHaveTextContent("Engine oil");
  });

  it("renders NoDataState when there are no service records", () => {
    wrap(<ServiceHistoryTable service={insufficient.service} unavailableProviders={[]} />);
    expect(
      screen.getByText("No historical records available from this source."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("ImportHistoryTimeline", () => {
  it("lists events oldest first with a label and source for each", () => {
    wrap(<ImportHistoryTimeline events={[...high.import_export].reverse()} />);
    const list = screen.getByRole("list", { name: "Import and export events" });
    const items = [...list.querySelectorAll<HTMLElement>(":scope > li")];
    expect(items.map((li) => li.dataset.event)).toEqual([
      "auction",
      "export_certificate",
      "arrival",
      "kenya_registration",
    ]);
    expect(items[0]).toHaveTextContent("30 Jan 2023");
    expect(items[0]?.querySelector("svg")).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "View source for the export certificate on 14 Mar 2023" }),
    ).toBeInTheDocument();
  });

  it("renders NoDataState when there are no events", () => {
    wrap(<ImportHistoryTimeline events={[]} />);
    expect(
      screen.getByText("No historical records available from this source."),
    ).toBeInTheDocument();
  });
});

describe("Data sources", () => {
  it("shows kind, state, records and retrieval date for a source", () => {
    wrap(<DataSourceCard source={high.sources[3]!} />);
    expect(
      screen.getByRole("heading", { name: "DEMO Japan Export Certification" }),
    ).toBeInTheDocument();
    expect(screen.getByText("File import")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Japan")).toBeInTheDocument();
    expect(screen.getByText("Demo source")).toBeInTheDocument();
    expect(screen.getByText("4 Dec 2026, 10:59 EAT")).toBeInTheDocument();
  });

  it("marks the unavailable UK source and says its records are missing from the report", () => {
    wrap(<DataSourcesSection sources={high.sources} />);
    const card = screen.getByRole("article", { name: "DEMO UK Roadworthiness Records" });
    expect(within(card).getByText("Unavailable")).toBeInTheDocument();
    expect(
      within(card).getByText("Records this source may hold are not included in this report."),
    ).toBeInTheDocument();
    expect(within(card).getByText("Not retrieved")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(high.sources.length);
    expect(screen.getByRole("list", { name: "What source states mean" })).toBeInTheDocument();
  });

  it("lists every limitation", () => {
    wrap(<LimitationsSection limitations={high.limitations} />);
    const items = within(
      screen.getByRole("list", { name: "Limitations of this report" }),
    ).getAllByRole("listitem");
    expect(items).toHaveLength(high.limitations.length);
  });

  it("renders NoDataState when no sources were checked", () => {
    wrap(<DataSourcesSection sources={[]} />);
    expect(
      screen.getByText("No historical records available from this source."),
    ).toBeInTheDocument();
  });
});

describe("ReportView history sections", () => {
  it("gives every group of records a heading under its section, and no heading wraps the accident cards wrongly", () => {
    wrap(<ReportView report={high} />);
    const h3 = (id: string) =>
      [...document.getElementById(id)!.querySelectorAll("h3")].map((h) => h.textContent);
    expect(h3("accidents")).toEqual(["Accident records"]);
    expect(h3("import_export")).toEqual(["Import and export events"]);
    expect(h3("sources")[0]).toBe("Sources checked");
    expect(screen.getByRole("group", { name: "Damage areas" })).toBeInTheDocument();
  });

  it("heads the ownership timeline when there are events", () => {
    wrap(<OwnershipTimeline ownership={medium.ownership} />);
    expect(screen.getByRole("heading", { level: 3, name: "Ownership events" })).toBeInTheDocument();
  });

  it("names service sources uniquely even for records on the same date", () => {
    const record = medium.service.records[0]!;
    const twin = {
      ...record,
      id: "twin",
      category: "Tyre replacement",
      provider_name: "DEMO Tyre Shop",
    };
    wrap(<ServiceHistoryTable service={{ records: [record, twin], gaps: [] }} />);
    const names = screen
      .getAllByRole("button", { name: /^View source for/ })
      .map((b) => b.getAttribute("aria-label"));
    expect(new Set(names).size).toBe(2);
    expect(names[0]).toBe(
      "View source for the 1 Mar 2017 annual service record from DEMO Garage Leeds Central",
    );
  });

  it("mounts every section in spec order", () => {
    wrap(<ReportView report={high} />);
    expect(REPORT_SECTIONS.map((s) => s.key)).toEqual([
      "overview",
      "risk",
      "countries",
      "mileage",
      "accidents",
      "ownership",
      "service",
      "import_export",
      "sources",
    ]);
    for (const name of [
      "Accidents",
      "Ownership",
      "Service history",
      "Import & export",
      "Data sources",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  it("renders NoDataState in the low-risk accidents section", () => {
    wrap(<ReportView report={low} />);
    const section = document.getElementById("accidents")!;
    expect(
      within(section).getByText("No historical records available from this source."),
    ).toBeInTheDocument();
  });

  it("shows Unavailable for the UK source in the high-risk sources section", () => {
    wrap(<ReportView report={high} />);
    const section = document.getElementById("sources")!;
    const card = within(section).getByRole("article", { name: "DEMO UK Roadworthiness Records" });
    expect(within(card).getByText("Unavailable")).toBeInTheDocument();
  });

  it("never links a risk reason to a section that is not rendered", () => {
    const rendered = new Set(REPORT_SECTIONS.filter((s) => s.render).map((s) => s.key));
    for (const report of Object.values(REPORT_FIXTURES)) {
      for (const reason of report.risk.reasons) {
        const ok =
          reason.section === "overview" ||
          reason.section === "risk" ||
          rendered.has(reason.section);
        expect(ok, `${report.report_id} ${reason.code} → ${reason.section}`).toBe(true);
      }
    }
  });
});
