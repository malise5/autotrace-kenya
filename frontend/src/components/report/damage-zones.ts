/**
 * Geometry, names and fills of the damage diagram, shared by the interactive on-screen diagram and
 * the static printed one. Plain module (no "use client"): server components may import it.
 */
import type { FullReport } from "@/lib/api/schemas";

export type DamageZone = FullReport["accidents"][number]["zones"][number];
export type Zone = DamageZone["zone"];
export type ZoneSeverity = DamageZone["severity"];

export const ZONE_NAMES: Readonly<Record<Zone, string>> = {
  front: "Front",
  rear: "Rear",
  left: "Left",
  right: "Right",
  roof: "Roof",
  undercarriage: "Undercarriage",
};

const SEVERITY_RANK: Readonly<Record<ZoneSeverity, number>> = { minor: 1, moderate: 2, severe: 3 };

/** Fill per recorded severity; the text label always accompanies it (aria-label, legend, card chips). */
export const FILLS: Readonly<Record<ZoneSeverity | "none", string>> = {
  none: "fill-surface",
  minor: "fill-[#FDE68A]",
  moderate: "fill-[#F59E0B]",
  severe: "fill-critical",
};

export const LEGEND: readonly { key: ZoneSeverity | "none"; label: string }[] = [
  { key: "none", label: "No recorded damage" },
  { key: "minor", label: "Minor" },
  { key: "moderate", label: "Moderate" },
  { key: "severe", label: "Severe" },
];

/** Most severe recorded damage per zone across every record. */
export function worstByZone(zones: readonly DamageZone[]): Map<Zone, ZoneSeverity> {
  const worst = new Map<Zone, ZoneSeverity>();
  for (const { zone, severity } of zones) {
    const current = worst.get(zone);
    if (!current || SEVERITY_RANK[severity] > SEVERITY_RANK[current]) worst.set(zone, severity);
  }
  return worst;
}

// Top-down outline, front at the top, so the car's left is on the viewer's left. Zones are inset
// from each other so a selection or focus stroke is never painted over by a neighbour. Drawn at
// 144px wide (0.9 px per unit), the narrowest targets (sides, undercarriage) stay at least 24px.
export const BODY_ZONES: readonly {
  zone: Exclude<Zone, "undercarriage">;
  d: string;
  label: { x: number; y: number; vertical?: boolean };
}[] = [
  {
    zone: "front",
    d: "M22 54 C22 26 40 10 64 10 H96 C120 10 138 26 138 54 V74 H22 Z",
    label: { x: 80, y: 46 },
  },
  { zone: "left", d: "M22 80 H50 V200 H22 Z", label: { x: 36, y: 140, vertical: true } },
  { zone: "roof", d: "M56 80 H104 V200 H56 Z", label: { x: 80, y: 144 } },
  { zone: "right", d: "M110 80 H138 V200 H110 Z", label: { x: 124, y: 140, vertical: true } },
  {
    zone: "rear",
    d: "M22 206 H138 V230 C138 254 120 270 96 270 H64 C40 270 22 254 22 230 Z",
    label: { x: 80, y: 244 },
  },
];

/** Accessible name of a zone: its recorded severity, or the absence of a record. */
export function zoneLabel(zone: Zone, severity: ZoneSeverity | undefined): string {
  return `${ZONE_NAMES[zone]}: ${severity ?? "no recorded damage"}`;
}

/** Text on a zone: white on the severe fill, ink elsewhere, so it stays legible on every fill. */
export const labelTone = (severity: ZoneSeverity | undefined) =>
  severity === "severe" ? "fill-white" : "fill-ink-900";
