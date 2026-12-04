import { describe, expect, it } from "vitest";
import {
  countryName,
  formatDate,
  formatDateTime,
  formatKes,
  formatKm,
  formatMileage,
} from "./format";

describe("format", () => {
  it("formats km with grouping", () => {
    expect(formatKm(92000)).toBe("92,000 km");
    expect(formatKm(1234.6)).toBe("1,235 km");
  });
  it("formats whole Kenyan shillings with grouping", () => {
    expect(formatKes(1500)).toBe("KES 1,500");
    expect(formatKes(0)).toBe("KES 0");
    expect(formatKes(125000)).toBe("KES 125,000");
    expect(formatKes(1499.6)).toBe("KES 1,500");
  });
  it("formats mileage with unit", () => {
    expect(formatMileage(38214, "mi")).toBe("38,214 mi");
    expect(formatMileage(38214, "km")).toBe("38,214 km");
  });
  it("formats date-only strings without shifting the day", () => {
    expect(formatDate("2023-03-14")).toBe("14 Mar 2023");
    expect(formatDate("2023-01-01")).toBe("1 Jan 2023");
  });
  it("abbreviates September as Sep, like every other month", () => {
    expect(formatDate("2022-09-03")).toBe("3 Sep 2022");
    expect(formatDateTime("2022-09-03T07:42:00Z")).toBe("3 Sep 2022, 10:42 EAT");
  });
  it("formats timestamps in Nairobi time", () => {
    expect(formatDateTime("2023-03-14T07:42:00Z")).toBe("14 Mar 2023, 10:42 EAT");
    expect(formatDateTime("2023-03-14T22:30:00Z")).toBe("15 Mar 2023, 01:30 EAT");
  });
  it("formats dates from timestamps in Nairobi time", () => {
    expect(formatDate("2023-03-14T22:30:00Z")).toBe("15 Mar 2023");
  });
  it("resolves country names", () => {
    expect(countryName("JP")).toBe("Japan");
    expect(countryName("ke")).toBe("Kenya");
  });
  it("never throws on malformed country codes", () => {
    expect(countryName("")).toBe("");
    expect(countryName("JPN")).toBe("JPN");
    expect(countryName("j-p")).toBe("J-P");
    expect(countryName("12")).toBe("12");
  });
  it("returns unparseable dates unchanged", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
    expect(formatDateTime("not-a-date")).toBe("not-a-date");
  });
});
