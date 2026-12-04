import type { FullReport } from "@/lib/api/schemas";
import {
  dateToTime,
  formatKmTick,
  kmTicks,
  mileageChartSummary,
  sortReadings,
  timeDomain,
  yearTicks,
} from "./mileage-chart-utils";

type Mileage = FullReport["mileage"];

const WIDTH = 680;
const HEIGHT = 168;
const PAD = { top: 10, right: 14, bottom: 22, left: 52 } as const;

/**
 * Static odometer chart for print (no Recharts): readings on a real time axis, inconsistent readings
 * as amber diamonds joined by a dashed segment. The readings table below it is the source of truth.
 */
export function MileageSparkline({ readings, anomalies }: Pick<Mileage, "readings" | "anomalies">) {
  if (readings.length === 0) return null;
  const sorted = sortReadings(readings);
  const anomalyIds = new Set(anomalies.flatMap((a) => a.reading_ids));
  const times = sorted.map((r) => dateToTime(r.date));
  const [tMin, tMax] = timeDomain(times);
  const ticksY = kmTicks(Math.max(...sorted.map((r) => r.value_km), 1));
  const yMax = ticksY.at(-1) ?? 1;

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (t: number) => PAD.left + ((t - tMin) / (tMax - tMin)) * plotW;
  const y = (km: number) => PAD.top + plotH - (km / yMax) * plotH;

  const points = sorted.map((r, i) => ({
    reading: r,
    x: x(times[i]!),
    y: y(r.value_km),
    anomaly: anomalyIds.has(r.id),
  }));
  const line = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const years = yearTicks([tMin, tMax]);

  return (
    <svg
      role="img"
      aria-label={mileageChartSummary(readings, anomalies)}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-auto w-full"
    >
      {ticksY.map((km) => (
        <g key={km}>
          <line
            x1={PAD.left}
            x2={WIDTH - PAD.right}
            y1={y(km)}
            y2={y(km)}
            className="stroke-border"
            strokeWidth={1}
          />
          <text
            x={PAD.left - 8}
            y={y(km)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-ink-600 text-[10px]"
          >
            {formatKmTick(km)}
          </text>
        </g>
      ))}
      {years.map((t) => (
        <text
          key={t}
          x={x(t)}
          y={HEIGHT - 6}
          textAnchor="middle"
          className="fill-ink-600 text-[10px]"
        >
          {new Date(t).getUTCFullYear()}
        </text>
      ))}
      <path
        d={line}
        fill="none"
        className="stroke-navy-900"
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
      {points.slice(1).map((p, i) => {
        const prev = points[i]!;
        // A segment between two readings of the same inconsistency is drawn dashed amber.
        if (!(p.anomaly && prev.anomaly)) return null;
        return (
          <line
            key={p.reading.id}
            x1={prev.x}
            y1={prev.y}
            x2={p.x}
            y2={p.y}
            className="stroke-warning"
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        );
      })}
      {points.map((p) =>
        p.anomaly ? (
          <rect
            key={p.reading.id}
            data-anomaly-point
            x={p.x - 5}
            y={p.y - 5}
            width={10}
            height={10}
            transform={`rotate(45 ${p.x} ${p.y})`}
            className="fill-warning stroke-surface"
            strokeWidth={1.5}
          />
        ) : (
          <circle
            key={p.reading.id}
            cx={p.x}
            cy={p.y}
            r={3.5}
            className="fill-navy-900 stroke-surface"
            strokeWidth={1.5}
          />
        ),
      )}
    </svg>
  );
}
