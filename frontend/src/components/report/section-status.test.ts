import { describe, expect, it } from "vitest";
import type { FullReport } from "@/lib/api/schemas";
import { getReportFixture } from "@/lib/demo/scenarios";
import { sectionStatus } from "./section-status";

function fixture(id: string): FullReport {
  const report = getReportFixture(id);
  if (!report) throw new Error(`missing fixture ${id}`);
  return report;
}

const high = fixture("ATK-7Q4M-2X9D");
const low = fixture("ATK-3LWD-8K2P");
const medium = fixture("ATK-9VHN-4T6R");
const insufficient = fixture("ATK-2BCX-7M5J");

describe("sectionStatus", () => {
  it("is critical when a critical reason points at the section", () => {
    expect(sectionStatus(high, "mileage")).toBe("critical");
    expect(sectionStatus(high, "accidents")).toBe("critical");
  });

  it("is empty when the section has no records, even with an info reason", () => {
    expect(sectionStatus(low, "accidents")).toBe("empty");
  });

  it("is warning for the highest warning reason", () => {
    expect(sectionStatus(medium, "accidents")).toBe("warning");
  });

  it("treats info reasons as ok when the section has records", () => {
    expect(sectionStatus(low, "mileage")).toBe("ok");
    expect(sectionStatus(high, "service")).toBe("ok");
  });

  it("counts ownership changes without events as records", () => {
    expect(sectionStatus(high, "ownership")).toBe("ok");
    expect(sectionStatus(insufficient, "ownership")).toBe("empty");
  });

  it("mirrors the risk level for the risk section", () => {
    expect(sectionStatus(high, "risk")).toBe("critical");
    expect(sectionStatus(medium, "risk")).toBe("warning");
    expect(sectionStatus(low, "risk")).toBe("ok");
    expect(sectionStatus(insufficient, "risk")).toBe("empty");
  });

  it("is ok for the overview of an identified vehicle", () => {
    expect(sectionStatus(insufficient, "overview")).toBe("ok");
  });
});
