import type { FullReport } from "@/lib/api/schemas";

type Mileage = FullReport["mileage"];
export type MileageReading = Mileage["readings"][number];
export type MileageAnomaly = Mileage["anomalies"][number];

/** Chart height, shared with its lazy-loading skeleton so the layout never jumps (Recharts-free module). */
export const MILEAGE_CHART_HEIGHT = "h-[280px] md:h-[340px]";

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A calendar date as a UTC timestamp, for a time-scaled axis. */
export function dateToTime(iso: string): number {
  const match = DATE_ONLY.exec(iso);
  if (match) return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(iso).getTime();
}

export function sortReadings(readings: readonly MileageReading[]): MileageReading[] {
  return [...readings].sort((a, b) => dateToTime(a.date) - dateToTime(b.date));
}

/**
 * Pairs of readings to join with a dashed anomaly segment: both readings belong to the same
 * anomaly and are next to each other in date order. A segment never skips over a reading in
 * between, which would draw a line the data does not have. Each pair appears once.
 */
export function anomalySegments(
  readings: readonly MileageReading[],
  anomalies: readonly MileageAnomaly[],
): { key: string; ids: readonly [string, string] }[] {
  const sorted = sortReadings(readings);
  const segments = new Map<string, readonly [string, string]>();
  for (const anomaly of anomalies) {
    const ids = new Set(anomaly.reading_ids);
    for (let i = 0; i + 1 < sorted.length; i++) {
      const a = sorted[i]!.id;
      const b = sorted[i + 1]!.id;
      if (ids.has(a) && ids.has(b)) segments.set(`${a}~${b}`, [a, b]);
    }
  }
  return [...segments].map(([key, ids]) => ({ key, ids }));
}

const ANOMALY_NOUNS: Record<MileageAnomaly["type"], { one: string; many: string }> = {
  decrease: { one: "decrease", many: "decreases" },
  implausible_rate: { one: "unusual rate of change", many: "unusual rates of change" },
  unit_ambiguity: { one: "unit ambiguity", many: "unit ambiguities" },
};

const countWord = (n: number) => (n === 1 ? "one" : String(n));

/** Text alternative for the chart; the readings table below it carries the full data. */
export function mileageChartSummary(
  readings: readonly MileageReading[],
  anomalies: readonly MileageAnomaly[],
): string {
  const years = sortReadings(readings).map((r) => r.date.slice(0, 4));
  const first = years[0];
  const last = years.at(-1);
  const span =
    readings.length === 1
      ? `One mileage reading from ${first}`
      : first === last
        ? `Mileage readings from ${first}`
        : `Mileage readings from ${first} to ${last}`;

  const counts = new Map<MileageAnomaly["type"], number>();
  for (const anomaly of anomalies) counts.set(anomaly.type, (counts.get(anomaly.type) ?? 0) + 1);
  const findings = [...counts].map(
    ([type, n]) =>
      `${countWord(n)} ${n === 1 ? ANOMALY_NOUNS[type].one : ANOMALY_NOUNS[type].many}`,
  );
  return `${span}; ${findings.length > 0 ? `${findings.join(", ")} detected` : "no inconsistencies detected"}`;
}

const KM_STEPS = [
  1_000, 2_000, 2_500, 5_000, 10_000, 20_000, 25_000, 50_000, 100_000, 200_000, 250_000, 500_000,
];
const MAX_INTERVALS = 5;

/** Round kilometre ticks from zero that cover `max` in at most five intervals. */
export function kmTicks(max: number): number[] {
  const step =
    KM_STEPS.find((s) => Math.ceil(max / s) <= MAX_INTERVALS) ??
    10 ** Math.ceil(Math.log10(max / MAX_INTERVALS));
  const intervals = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: intervals + 1 }, (_, i) => i * step);
}

/** Compact axis label: 0, 2.5k km, 50k km. */
export function formatKmTick(value: number): string {
  if (value === 0) return "0";
  return value >= 1_000 ? `${value / 1_000}k km` : `${value} km`;
}

/** 1 January of every year inside `[min, max]`. */
export function yearTicks([min, max]: readonly [number, number]): number[] {
  const ticks: number[] = [];
  for (let year = new Date(min).getUTCFullYear(); ; year++) {
    const tick = Date.UTC(year, 0, 1);
    if (tick > max) break;
    if (tick >= min) ticks.push(tick);
  }
  return ticks;
}

const DAY = 86_400_000;

/** X domain padded so the first and last points are not clipped against the plot edge. */
export function timeDomain(times: readonly number[]): [number, number] {
  const min = Math.min(...times);
  const max = Math.max(...times);
  const pad = Math.max((max - min) * 0.04, 60 * DAY);
  return [min - pad, max + pad];
}
