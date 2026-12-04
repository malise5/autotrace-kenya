import type { FullReport, ProviderState } from "@/lib/api/schemas";
import { countryName } from "@/lib/format";

/** States in which a source was not checked, so anything it holds is missing from the report. */
export const isUnchecked = (state: ProviderState) =>
  state === "unavailable" || state === "timed_out";

/**
 * Sources that could not be checked for this report. Sections with no records name them, because
 * an empty section is only meaningful for the sources that actually answered.
 */
export function unavailableProviderNames(report: Pick<FullReport, "sources">): string[] {
  return report.sources
    .filter((source) => isUnchecked(source.state))
    .map((source) => source.organization);
}

/** Oldest first by ISO date; `Array.prototype.sort` is stable, so same-day records keep API order. */
export function byDateAscending(a: { date: string }, b: { date: string }): number {
  return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
}

/** Newest first; same-day records keep the order the API sent. */
export function newestFirst<T extends { date: string }>(records: readonly T[]): T[] {
  return [...records].sort((a, b) => byDateAscending(b, a));
}

/** Sources and records from the demo data set are always named with a `DEMO ` prefix. */
export const isDemoSource = (source: { organization: string }) =>
  source.organization.startsWith("DEMO ");

type ReportSource = FullReport["sources"][number];

/** What a source contributed, worded so an unchecked source never reads as "0 records". */
export function sourceRecordsLabel(source: ReportSource): string {
  if (isUnchecked(source.state)) return "Not checked";
  if (source.state === "not_applicable") return "Not applicable";
  return String(source.records_contributed);
}

// Vehicle identity

type Vehicle = FullReport["vehicle"];

/** 1496 cc → "1.5 L". */
export function formatEngineCapacity(cc: number): string {
  return `${(cc / 1000).toFixed(1)} L`;
}

/** "Toyota Fielder 2017"; an unidentified make/model falls back to the identifier. */
export function vehicleTitle(vehicle: Vehicle): string {
  const name = [vehicle.make, vehicle.model, vehicle.year]
    .filter((part) => part !== null && String(part).trim() !== "")
    .join(" ");
  return name || (vehicle.vin ?? vehicle.chassis_number);
}

export interface VehicleIdentifier {
  label: string;
  value: string;
}

export function vehicleIdentifiers(vehicle: Vehicle): VehicleIdentifier[] {
  const ids: VehicleIdentifier[] =
    vehicle.vin !== null && vehicle.vin === vehicle.chassis_number
      ? [{ label: "VIN", value: vehicle.vin }]
      : [
          { label: "Chassis number", value: vehicle.chassis_number },
          ...(vehicle.vin !== null ? [{ label: "VIN", value: vehicle.vin }] : []),
        ];
  if (vehicle.engine_number !== null)
    ids.push({ label: "Engine number", value: vehicle.engine_number });
  return ids;
}

export interface VehicleSpec {
  label: string;
  value: string;
  country?: string;
}

export function vehicleSpecs(vehicle: Vehicle): VehicleSpec[] {
  const specs: VehicleSpec[] = [];
  if (vehicle.engine_capacity_cc !== null)
    specs.push({
      label: "Engine capacity",
      value: formatEngineCapacity(vehicle.engine_capacity_cc),
    });
  if (vehicle.fuel_type) specs.push({ label: "Fuel", value: vehicle.fuel_type });
  if (vehicle.transmission) specs.push({ label: "Transmission", value: vehicle.transmission });
  if (vehicle.body_type) specs.push({ label: "Body", value: vehicle.body_type });
  if (vehicle.colour) specs.push({ label: "Colour", value: vehicle.colour });
  if (vehicle.country_of_origin)
    specs.push({
      label: "Country of origin",
      value: countryName(vehicle.country_of_origin),
      country: vehicle.country_of_origin,
    });
  return specs;
}

// Service

type Service = FullReport["service"];
export type ServiceRow =
  | { kind: "record"; record: Service["records"][number] }
  | { kind: "gap"; gap: Service["gaps"][number] };

/**
 * Records oldest first, each gap placed where it starts. A gap that starts on a record's date
 * follows that record, because the gap is measured from it.
 */
export function serviceRows(service: Service): ServiceRow[] {
  const keyed = [
    ...service.records.map((record) => ({
      date: record.date,
      rank: 0,
      row: { kind: "record", record } as ServiceRow,
    })),
    ...service.gaps.map((gap) => ({
      date: gap.from,
      rank: 1,
      row: { kind: "gap", gap } as ServiceRow,
    })),
  ];
  keyed.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.rank - b.rank));
  return keyed.map((k) => k.row);
}

// Journey

type JourneyLeg = FullReport["journey"][number];

export const JOURNEY_EVENT_LABELS: Readonly<Record<JourneyLeg["event"], string>> = {
  export: "Export",
  import: "Import",
};

/** One arrow on the strip: every evidenced event of a single move between two countries. */
export interface JourneyHop {
  from: string;
  to: string;
  events: JourneyLeg[];
}

/** A chain of hops where each starts in the country the previous one ended in. */
export type JourneyRoute = JourneyHop[];

/**
 * Groups journey events into routes in date order. Consecutive events for the same move share one
 * arrow; a move only continues a route when it starts where the route ends, so no leg between two
 * countries is ever inferred.
 */
export function buildRoutes(journey: readonly JourneyLeg[]): JourneyRoute[] {
  const legs = [...journey].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const routes: JourneyRoute[] = [];
  for (const leg of legs) {
    const route = routes.at(-1);
    const hop = route?.at(-1);
    if (route && hop && hop.from === leg.from_country && hop.to === leg.to_country) {
      hop.events.push(leg);
    } else if (route && hop && hop.to === leg.from_country) {
      route.push({ from: leg.from_country, to: leg.to_country, events: [leg] });
    } else {
      routes.push([{ from: leg.from_country, to: leg.to_country, events: [leg] }]);
    }
  }
  return routes;
}

export const NO_ROUTE_TEXT =
  "No export or import events link these countries, so no route is shown.";

/** Countries with records that no evidenced move connects, and the heading they go under. */
export function unconnectedCountries<C extends { country: string }>(
  countries: readonly C[],
  journey: readonly JourneyLeg[],
) {
  const connected = new Set(journey.flatMap((leg) => [leg.from_country, leg.to_country]));
  return {
    countries: countries.filter((c) => !connected.has(c.country)),
    title: journey.length > 0 ? "Other countries with records" : "Countries with records",
  };
}
