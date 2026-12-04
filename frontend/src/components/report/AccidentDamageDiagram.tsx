"use client";

import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import {
  BODY_ZONES,
  FILLS,
  labelTone,
  LEGEND,
  worstByZone,
  ZONE_NAMES,
  zoneLabel,
  type DamageZone,
  type Zone,
  type ZoneSeverity,
} from "./damage-zones";

export interface AccidentDamageDiagramProps {
  zones: readonly DamageZone[];
  selectedZone?: Zone | null;
  /** Called with the pressed zone, or `null` when the selected zone is pressed again. */
  onSelect?(zone: Zone | null): void;
  className?: string;
}

interface ZoneProps {
  zone: Zone;
  severity: ZoneSeverity | undefined;
  selected: boolean;
  onPress(): void;
}

function zoneClass(severity: ZoneSeverity | undefined, selected: boolean): string {
  return cn(
    "cursor-pointer transition-[stroke,stroke-width] duration-150 outline-none motion-reduce:transition-none",
    FILLS[severity ?? "none"],
    severity ? "stroke-ink-600/50" : "stroke-ink-400",
    "hover:stroke-navy-900 focus-visible:stroke-blue-600 focus-visible:[stroke-width:3]",
    selected && "stroke-navy-900 [stroke-width:3]",
  );
}

function onActivate(onPress: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPress();
    }
  };
}

function BodyZone({
  zone,
  d,
  label,
  severity,
  selected,
  onPress,
}: ZoneProps & (typeof BODY_ZONES)[number]) {
  return (
    <g>
      <path
        d={d}
        role="button"
        tabIndex={0}
        aria-label={zoneLabel(zone, severity)}
        aria-pressed={selected}
        strokeWidth={1.5}
        className={zoneClass(severity, selected)}
        onClick={onPress}
        onKeyDown={onActivate(onPress)}
      />
      <text
        x={label.x}
        y={label.y}
        aria-hidden="true"
        textAnchor="middle"
        dominantBaseline="middle"
        transform={label.vertical ? `rotate(-90 ${label.x} ${label.y})` : undefined}
        className={cn(
          "pointer-events-none text-[11px] font-medium select-none",
          labelTone(severity),
        )}
      >
        {ZONE_NAMES[zone]}
      </text>
    </g>
  );
}

/**
 * Where recorded damage is, as a top-down outline with an undercarriage inset. Each zone is a
 * toggle button named with its severity; the legend and the accident cards carry the same text.
 */
export function AccidentDamageDiagram({
  zones,
  selectedZone = null,
  onSelect,
  className,
}: AccidentDamageDiagramProps) {
  const worst = worstByZone(zones);
  const press = (zone: Zone) => () => onSelect?.(selectedZone === zone ? null : zone);
  const under = worst.get("undercarriage");

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-6 gap-y-4 lg:flex-col",
        className,
      )}
    >
      <svg
        role="group"
        aria-label="Damage diagram"
        viewBox="0 0 160 318"
        className="h-auto w-36 shrink-0 overflow-visible"
        focusable="false"
      >
        {BODY_ZONES.map((entry) => (
          <BodyZone
            key={entry.zone}
            {...entry}
            severity={worst.get(entry.zone)}
            selected={selectedZone === entry.zone}
            onPress={press(entry.zone)}
          />
        ))}
        {/* Inset below the outline: the underside cannot be drawn from above. */}
        <g>
          <rect
            x={22}
            y={284}
            width={116}
            height={30}
            rx={10}
            role="button"
            tabIndex={0}
            aria-label={zoneLabel("undercarriage", under)}
            aria-pressed={selectedZone === "undercarriage"}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            className={zoneClass(under, selectedZone === "undercarriage")}
            onClick={press("undercarriage")}
            onKeyDown={onActivate(press("undercarriage"))}
          />
          <text
            x={80}
            y={300}
            aria-hidden="true"
            textAnchor="middle"
            dominantBaseline="middle"
            className={cn(
              "pointer-events-none text-[11px] font-medium select-none",
              labelTone(under),
            )}
          >
            {ZONE_NAMES.undercarriage}
          </text>
        </g>
      </svg>
      <ul aria-label="Damage severity key" className="grid gap-1.5 text-xs text-ink-600">
        {LEGEND.map(({ key, label }) => (
          <li key={key} className="flex items-center gap-1.5">
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 shrink-0">
              <rect
                x={0.75}
                y={0.75}
                width={10.5}
                height={10.5}
                rx={2}
                strokeWidth={1.5}
                className={cn(FILLS[key], key === "none" ? "stroke-ink-400" : "stroke-transparent")}
              />
            </svg>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
