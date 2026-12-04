"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type ActiveDotProps,
  type DotItemDotProps,
  type TooltipContentProps,
} from "recharts";
import { countryName, formatDate, formatKm, formatMileage } from "@/lib/format";
import {
  anomalySegments,
  dateToTime,
  formatKmTick,
  MILEAGE_CHART_HEIGHT,
  kmTicks,
  mileageChartSummary,
  sortReadings,
  timeDomain,
  yearTicks,
  type MileageAnomaly,
  type MileageReading,
} from "./mileage-chart-utils";

// Spec §12 tokens: blue-600 is the chart line, warning marks anomalies, border is the grid.
const LINE = "#1D5FD1";
const ANOMALY = "#B45309";
const GRID = "#E3E8EF";
const INK_600 = "#475569";
const SURFACE = "#FFFFFF";

export interface MileageHistoryChartProps {
  readings: readonly MileageReading[];
  anomalies: readonly MileageAnomaly[];
}

interface Point extends MileageReading {
  time: number;
  anomaly: boolean;
}

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: Point;
}

function ReadingDot({ cx, cy, payload }: DotProps) {
  if (cx === undefined || cy === undefined || !payload) return null;
  if (!payload.anomaly) {
    return <circle cx={cx} cy={cy} r={4} fill={LINE} stroke={SURFACE} strokeWidth={2} />;
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={5.5} fill={ANOMALY} stroke={SURFACE} strokeWidth={2} />
      <text x={cx} y={cy - 14} textAnchor="middle" fontSize={14} fill={ANOMALY}>
        ⚠
      </text>
    </g>
  );
}

function ActiveDot({ cx, cy, payload }: DotProps) {
  if (cx === undefined || cy === undefined || !payload) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={payload.anomaly ? 7 : 6}
      fill={payload.anomaly ? ANOMALY : LINE}
      stroke={SURFACE}
      strokeWidth={2}
    />
  );
}

function ReadingTooltip({ active, payload }: TooltipContentProps) {
  const point = active ? (payload?.[0]?.payload as Point | undefined) : undefined;
  if (!point) return null;
  return (
    <div className="flex max-w-64 flex-col gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink-600 shadow-card">
      <span className="tabular text-sm font-semibold text-ink-900">{formatKm(point.value_km)}</span>
      {point.unit !== "km" && (
        <span className="tabular">Recorded as {formatMileage(point.value, point.unit)}</span>
      )}
      <span className="tabular">
        {formatDate(point.date)} · {countryName(point.country)}
      </span>
      <span>{point.source.organization}</span>
      {point.anomaly && <span className="font-medium text-warning">⚠ Part of inconsistency</span>}
    </div>
  );
}

/**
 * Odometer readings over time on a true time scale, so gaps between readings keep their real
 * width. Anomalous readings are amber with a ⚠ and joined by a dashed amber segment. The chart is
 * a picture for sighted readers; its text alternative summarises it and the readings table below
 * carries every value.
 */
export function MileageHistoryChart({ readings, anomalies }: MileageHistoryChartProps) {
  const anomalyIds = new Set(anomalies.flatMap((a) => a.reading_ids));
  const data: Point[] = sortReadings(readings).map((r) => ({
    ...r,
    time: dateToTime(r.date),
    anomaly: anomalyIds.has(r.id),
  }));
  const domain = timeDomain(data.map((p) => p.time));
  const xTicks = yearTicks(domain);
  const yTicks = kmTicks(Math.max(...data.map((p) => p.value_km)));
  const segments = anomalySegments(readings, anomalies);

  return (
    <div
      role="img"
      aria-label={mileageChartSummary(readings, anomalies)}
      className={MILEAGE_CHART_HEIGHT}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 28, right: 16, bottom: 4, left: 4 }}
          accessibilityLayer={false}
        >
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={domain}
            ticks={xTicks}
            tickFormatter={(t: number) => String(new Date(t).getUTCFullYear())}
            tick={{ fill: INK_600, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            allowDataOverflow
          />
          <YAxis
            type="number"
            domain={[0, yTicks.at(-1) ?? 0]}
            ticks={yTicks}
            tickFormatter={formatKmTick}
            tick={{ fill: INK_600, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={72}
          />
          <Tooltip
            content={ReadingTooltip}
            cursor={{ stroke: INK_600, strokeWidth: 1, strokeDasharray: "2 3" }}
            isAnimationActive={false}
          />
          <Line
            dataKey="value_km"
            type="linear"
            stroke={LINE}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
            tooltipType="none"
          />
          {segments.map((segment) => {
            // The two readings are adjacent in date order, so connecting them skips no other point.
            const value = (p: Point) => (segment.ids.includes(p.id) ? p.value_km : null);
            return [
              // A surface-coloured underlay hides the blue line beneath the dashed amber segment.
              <Line
                key={`${segment.key}-underlay`}
                dataKey={value}
                connectNulls
                stroke={SURFACE}
                strokeWidth={4}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
                tooltipType="none"
              />,
              <Line
                key={segment.key}
                dataKey={value}
                connectNulls
                stroke={ANOMALY}
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                activeDot={false}
                isAnimationActive={false}
                tooltipType="none"
              />,
            ];
          })}
          {/* Points last, so markers sit above every line. */}
          <Line
            dataKey="value_km"
            stroke="none"
            dot={({ key, cx, cy, payload }: DotItemDotProps) => (
              <ReadingDot key={key ?? undefined} cx={cx} cy={cy} payload={payload as Point} />
            )}
            activeDot={({ cx, cy, payload }: ActiveDotProps) => (
              <ActiveDot cx={cx} cy={cy} payload={payload as Point} />
            )}
            isAnimationActive={false}
            name="Reading"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
