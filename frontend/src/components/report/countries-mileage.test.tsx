import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import type { FullReport } from "@/lib/api/schemas";
import { getReportFixture } from "@/lib/demo/scenarios";
import { CountryHistoryTimeline } from "./CountryHistoryTimeline";
import { CountrySection } from "./CountrySection";
import { EvidenceProvider } from "./EvidenceDrawer";
import { MileageAnomalyCard } from "./MileageAnomalyCard";
import { anomalySegments, kmTicks, mileageChartSummary, yearTicks } from "./mileage-chart-utils";
import { MileageReadingsTable } from "./MileageReadingsTable";
import { MileageSection } from "./MileageSection";
import { unavailableProviderNames } from "./report-utils";
import { VehicleJourneyMap } from "./VehicleJourneyMap";

function fixture(id: string): FullReport {
  const report = getReportFixture(id);
  if (!report) throw new Error(`missing fixture ${id}`);
  return report;
}

const high = fixture("ATK-7Q4M-2X9D");
const medium = fixture("ATK-9VHN-4T6R");
const insufficient = fixture("ATK-2BCX-7M5J");

const ANOMALY_SENTENCE =
  "Potential odometer inconsistency detected. A historical reading is higher than a later reading.";
const INNOCENT =
  "This may have an innocent explanation (e.g. instrument cluster replacement or a recording error). Ask the seller for documentation and check the odometer.";

function wrap(ui: ReactNode) {
  return render(<EvidenceProvider>{ui}</EvidenceProvider>);
}

describe("VehicleJourneyMap", () => {
  it("connects Japan to Kenya only through the evidenced export and import", () => {
    wrap(<VehicleJourneyMap countries={high.countries} journey={high.journey} />);
    const route = screen.getByRole("list", { name: "Evidenced route" });
    const items = [...route.querySelectorAll<HTMLElement>(":scope > li")];
    expect(items.map((li) => li.dataset.kind)).toEqual(["country", "move", "country"]);
    expect(items[0]).toHaveTextContent("Japan");
    expect(items[1]).toHaveTextContent("Export · 14 Mar 2023");
    expect(items[1]).toHaveTextContent("Import · 27 Apr 2023");
    expect(items[2]).toHaveTextContent("Kenya");
    expect(within(items[1]!).getAllByRole("button", { name: /View source for/ })).toHaveLength(2);
    expect(screen.queryByText("Other countries with records")).toBeNull();
  });

  it("lists a country with records but no journey event apart, without inferring a route", () => {
    const countries: FullReport["countries"] = [
      ...high.countries,
      {
        country: "AE",
        records: 1,
        earliest_event: "2023-03-30",
        latest_event: "2023-03-30",
        record_types: ["import_export"],
      },
    ];
    wrap(<VehicleJourneyMap countries={countries} journey={high.journey} />);
    const route = screen.getByRole("list", { name: "Evidenced route" });
    expect(within(route).queryByText(/United Arab Emirates/)).toBeNull();
    const others = screen.getByRole("list", { name: "Other countries with records" });
    expect(within(others).getByText("United Arab Emirates")).toBeInTheDocument();
    expect(screen.getByText("Other countries with records")).toBeInTheDocument();
  });

  it("never joins two moves that do not share a country", () => {
    const [exp] = high.journey;
    const journey: FullReport["journey"] = [
      { ...exp!, from_country: "JP", to_country: "AE", date: "2022-01-10" },
      { ...exp!, from_country: "GB", to_country: "KE", date: "2023-01-10" },
    ];
    wrap(<VehicleJourneyMap countries={[]} journey={journey} />);
    const routes = screen.getAllByRole("list", { name: "Evidenced route" });
    expect(routes).toHaveLength(2);
    expect(routes[0]).toHaveTextContent(/Japan.*United Arab Emirates/);
    expect(routes[1]).toHaveTextContent(/United Kingdom.*Kenya/);
  });

  it("says no route is shown when there are no export or import events", () => {
    wrap(<VehicleJourneyMap countries={insufficient.countries} journey={[]} />);
    expect(screen.queryByRole("list", { name: "Evidenced route" })).toBeNull();
    expect(screen.getByText(/No export or import events/)).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "Countries with records" })).getByText("Kenya"),
    ).toBeInTheDocument();
  });
});

describe("CountryHistoryTimeline", () => {
  it("renders a card per country with records, dates and record types", () => {
    wrap(<CountryHistoryTimeline countries={high.countries} />);
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(2);
    const japan = cards[0]!;
    expect(within(japan).getByRole("heading", { name: "Japan" })).toBeInTheDocument();
    expect(japan).toHaveTextContent("6 records");
    expect(japan).toHaveTextContent("12 Jun 2019 – 14 Mar 2023");
    for (const label of ["Mileage", "Accidents", "Service history", "Import & export"]) {
      expect(within(japan).getByText(label)).toBeInTheDocument();
    }
    expect(cards[1]).toHaveTextContent("3 records");
  });

  it("uses the singular and a single date when there is one record", () => {
    wrap(<CountryHistoryTimeline countries={insufficient.countries} />);
    const card = screen.getByRole("article");
    expect(card).toHaveTextContent("1 record");
    expect(card).toHaveTextContent("11 Feb 2020");
    expect(card).not.toHaveTextContent("–");
  });
});

describe("CountrySection", () => {
  it("shows the empty state, naming unavailable providers, when nothing was found", () => {
    wrap(<CountrySection countries={[]} journey={[]} unavailableProviders={["DEMO X"]} />);
    expect(
      screen.getByText("No historical records available from this source."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Missing records do not prove that an event never occurred."),
    ).toBeInTheDocument();
    expect(screen.getByText(/DEMO X/)).toBeInTheDocument();
  });
});

describe("MileageAnomalyCard", () => {
  it("states the exact sentence, both readings and the innocent-explanation caveat", () => {
    const anomaly = high.mileage.anomalies[0]!;
    wrap(<MileageAnomalyCard anomaly={anomaly} readings={high.mileage.readings} />);
    expect(screen.getByText(ANOMALY_SENTENCE)).toBeInTheDocument();
    expect(screen.getByText("92,000 km")).toBeInTheDocument();
    expect(screen.getByText("54,000 km")).toBeInTheDocument();
    expect(screen.getByText("30 Jan 2023")).toBeInTheDocument();
    expect(screen.getByText("9 Feb 2024")).toBeInTheDocument();
    expect(screen.getByText("DEMO Auction Records Japan")).toBeInTheDocument();
    expect(screen.getByText("DEMO Kenya Inspection Records")).toBeInTheDocument();
    expect(screen.getByText(INNOCENT)).toBeInTheDocument();
    // The explanation is shown once, without repeating the headline sentence.
    expect(screen.getAllByText(/Potential odometer inconsistency detected/)).toHaveLength(1);
  });
});

describe("MileageReadingsTable", () => {
  it("shows the original reading in miles alongside its kilometre conversion", () => {
    wrap(<MileageReadingsTable readings={medium.mileage.readings} anomalyReadingIds={new Set()} />);
    const table = screen.getByRole("table", { name: "Mileage readings" });
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((h) => h.textContent);
    expect(headers).toEqual([
      "Date",
      "Reading (original)",
      "Kilometres",
      "Country",
      "Source",
      "Status",
    ]);
    const row = within(table).getByText("38,214 mi").closest("[role=row]") as HTMLElement;
    expect(row).toHaveTextContent("61,499 km");
    expect(row).toHaveTextContent("United Kingdom");
    expect(within(row).getByText("Verified")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: /View source for/ })).toBeInTheDocument();
  });

  it("has a caption and names each row by its date", () => {
    const { container } = wrap(
      <MileageReadingsTable readings={high.mileage.readings} anomalyReadingIds={new Set()} />,
    );
    expect(container.querySelector("caption")).toHaveTextContent("Mileage readings");
    const rowHeaders = screen.getAllByRole("rowheader");
    expect(rowHeaders).toHaveLength(high.mileage.readings.length);
    for (const header of rowHeaders) expect(header).toHaveAttribute("scope", "row");
    expect(rowHeaders[0]).toHaveTextContent(/^\d{1,2} [A-Z][a-z]{2} \d{4}/);
  });

  it("marks rows that are part of an inconsistency with text, not only colour", () => {
    const ids = new Set(high.mileage.anomalies.flatMap((a) => a.reading_ids));
    wrap(<MileageReadingsTable readings={high.mileage.readings} anomalyReadingIds={ids} />);
    const rows = screen.getAllByRole("row").filter((r) => r.dataset.anomaly === "true");
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row).toHaveTextContent("Part of inconsistency");
    expect(screen.getAllByText("Part of inconsistency")).toHaveLength(2);
  });
});

describe("MileageSection", () => {
  it("puts the anomaly before the confidence line and the readings", () => {
    wrap(<MileageSection mileage={high.mileage} />);
    const sentence = screen.getByText(ANOMALY_SENTENCE);
    const confidence = screen.getByText(
      "Mileage confidence: High — Five readings from three independent providers, with no unit ambiguity.",
    );
    const table = screen.getByRole("table", { name: "Mileage readings" });
    expect(
      sentence.compareDocumentPosition(confidence) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      confidence.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "About mileage confidence" })).toBeInTheDocument();
  });

  it("renders the empty state with zero readings", () => {
    wrap(<MileageSection mileage={insufficient.mileage} unavailableProviders={["DEMO Y"]} />);
    expect(
      screen.getByText("No historical records available from this source."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Missing records do not prove that an event never occurred."),
    ).toBeInTheDocument();
    expect(screen.getByText(/DEMO Y/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("mileage chart helpers", () => {
  it("summarises the readings for assistive technology", () => {
    expect(mileageChartSummary(high.mileage.readings, high.mileage.anomalies)).toBe(
      "Mileage readings from 2019 to 2024; one decrease detected",
    );
    expect(mileageChartSummary(medium.mileage.readings, [])).toBe(
      "Mileage readings from 2017 to 2021; no inconsistencies detected",
    );
    expect(mileageChartSummary([high.mileage.readings[0]!], [])).toBe(
      "One mileage reading from 2019; no inconsistencies detected",
    );
  });

  it("joins anomaly readings only where they are adjacent in date order", () => {
    expect(anomalySegments(high.mileage.readings, high.mileage.anomalies)).toEqual([
      { key: "mil_7q4m_04~mil_7q4m_05", ids: ["mil_7q4m_04", "mil_7q4m_05"] },
    ]);
    // Readings 02 and 04 have reading 03 between them: no segment may skip over it.
    const nonAdjacent = {
      id: "anm_x",
      type: "decrease" as const,
      reading_ids: ["mil_7q4m_02", "mil_7q4m_04"],
      explanation: "",
    };
    expect(anomalySegments(high.mileage.readings, [nonAdjacent])).toEqual([]);
    // Unsorted input and a repeated pair still give each adjacent pair once.
    const reversed = [...high.mileage.readings].reverse();
    expect(
      anomalySegments(reversed, [...high.mileage.anomalies, ...high.mileage.anomalies]),
    ).toHaveLength(1);
  });

  it("produces clean kilometre ticks from zero", () => {
    expect(kmTicks(92_000)).toEqual([0, 20_000, 40_000, 60_000, 80_000, 100_000]);
    expect(kmTicks(61_499)).toEqual([0, 20_000, 40_000, 60_000, 80_000]);
    expect(kmTicks(41_200)).toEqual([0, 10_000, 20_000, 30_000, 40_000, 50_000]);
    expect(kmTicks(0)).toEqual([0, 1_000]);
  });

  it("puts year ticks on 1 January inside the domain", () => {
    const ticks = yearTicks([Date.UTC(2019, 5, 1), Date.UTC(2021, 5, 1)]);
    expect(ticks).toEqual([Date.UTC(2020, 0, 1), Date.UTC(2021, 0, 1)]);
  });
});

describe("unavailableProviderNames", () => {
  it("names unavailable and timed-out sources only", () => {
    expect(unavailableProviderNames(high)).toEqual(["DEMO UK Roadworthiness Records"]);
    expect(unavailableProviderNames(medium)).toEqual([]);
  });
});
