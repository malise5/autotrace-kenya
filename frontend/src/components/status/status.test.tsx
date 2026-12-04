import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { CountryFlag, FLAGS } from "./CountryFlag";
import { NoDataState } from "./NoDataState";
import { ProviderStatusIndicator } from "./ProviderStatusIndicator";
import { VehicleRiskBadge } from "./VehicleRiskBadge";
import { VerificationBadge } from "./VerificationBadge";

describe("VerificationBadge", () => {
  it.each([
    ["verified", "Verified"],
    ["unverified", "Unverified"],
    ["pending_review", "Pending review"],
    ["disputed", "Disputed"],
  ] as const)("renders %s with label and icon", (status, label) => {
    const { container } = render(<VerificationBadge status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

describe("VehicleRiskBadge", () => {
  it.each([
    ["low", "Low risk"],
    ["medium", "Medium risk"],
    ["high", "High risk"],
    ["insufficient_data", "Insufficient data"],
  ] as const)("renders %s with label and icon", (level, label) => {
    const { container } = render(<VehicleRiskBadge level={level} size="lg" />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

describe("ProviderStatusIndicator", () => {
  it("shows state label, record count and message for a search provider", () => {
    const { container } = render(
      <ProviderStatusIndicator
        provider={{
          provider_id: "p1",
          name: "DEMO Auction Records Japan",
          country: "JP",
          state: "completed",
          records_found: 3,
          message: "Auction sheet matched",
        }}
      />,
    );
    expect(screen.getByText("DEMO Auction Records Japan")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText(/3 records/)).toBeInTheDocument();
    expect(screen.getByText("Auction sheet matched")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it.each([
    ["pending", "Waiting"],
    ["querying", "Querying"],
    ["no_records", "No records"],
    ["unavailable", "Unavailable"],
    ["timed_out", "Timed out"],
    ["not_applicable", "Not applicable"],
  ] as const)("labels %s", (state, label) => {
    render(
      <ProviderStatusIndicator
        provider={{ provider_id: "p", name: "DEMO X", country: "KE", state }}
      />,
    );
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("supports report sources", () => {
    render(
      <ProviderStatusIndicator
        provider={{
          provider_id: "p",
          organization: "DEMO Kenya Inspections",
          country: "KE",
          kind: "api",
          state: "completed",
          records_contributed: 1,
          last_retrieved_at: null,
        }}
      />,
    );
    expect(screen.getByText("DEMO Kenya Inspections")).toBeInTheDocument();
    expect(screen.getByText(/1 record\b/)).toBeInTheDocument();
  });
});

describe("NoDataState", () => {
  it("renders both exact sentences", () => {
    render(<NoDataState />);
    expect(
      screen.getByText("No historical records available from this source."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Missing records do not prove that an event never occurred."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Not checked/)).toBeNull();
  });

  it("lists providers that did not respond", () => {
    render(<NoDataState unavailableProviders={["DEMO A", "DEMO B"]} />);
    expect(screen.getByText("Not checked: DEMO A, DEMO B did not respond.")).toBeInTheDocument();
  });
});

describe("CountryFlag", () => {
  it("labels the flag with the country name", () => {
    render(<CountryFlag code="JP" />);
    expect(screen.getByRole("img", { name: "Japan" })).toBeInTheDocument();
  });
  it("falls back to a labelled box showing the code for unknown countries", () => {
    render(<CountryFlag code="ZZ" />);
    expect(screen.getByRole("img", { name: "Unknown Region" })).toHaveTextContent("ZZ");
  });

  it("has a flag for every country used in the demo fixtures", () => {
    const dir = path.join(process.cwd(), "src/lib/demo/fixtures");
    const codes = new Set<string>();
    const walk = (node: unknown, key = ""): void => {
      if (typeof node === "string") {
        if (/country/i.test(key) && /^[A-Z]{2}$/.test(node)) codes.add(node);
      } else if (Array.isArray(node)) node.forEach((n) => walk(n, key));
      else if (node && typeof node === "object")
        Object.entries(node).forEach(([k, v]) => walk(v, k));
    };
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
      walk(JSON.parse(readFileSync(path.join(dir, f), "utf8")));
    }
    expect(codes.size).toBeGreaterThan(0);
    for (const c of codes) expect(FLAGS, c).toHaveProperty(c);
  });
});
