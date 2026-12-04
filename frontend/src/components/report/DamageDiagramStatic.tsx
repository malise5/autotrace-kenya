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
  type ZoneSeverity,
} from "./damage-zones";

const zoneStroke = (severity: ZoneSeverity | undefined) =>
  severity ? "stroke-ink-600/50" : "stroke-ink-400";

/**
 * Non-interactive damage diagram for print: the same outline and fills as the on-screen diagram,
 * named as one image that lists every zone's recorded severity.
 */
export function DamageDiagramStatic({
  zones,
  className,
}: {
  zones: readonly DamageZone[];
  className?: string;
}) {
  const worst = worstByZone(zones);
  const under = worst.get("undercarriage");
  const label = [...BODY_ZONES.map(({ zone }) => zone), "undercarriage" as const]
    .map((zone) => zoneLabel(zone, worst.get(zone)))
    .join("; ");

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <svg
        role="img"
        aria-label={`Damage diagram. ${label}`}
        viewBox="0 0 160 318"
        className="h-auto w-36 shrink-0"
      >
        {BODY_ZONES.map(({ zone, d, label: text }) => {
          const severity = worst.get(zone);
          return (
            <g key={zone}>
              <path
                d={d}
                strokeWidth={1.5}
                className={cn(FILLS[severity ?? "none"], zoneStroke(severity))}
              />
              <text
                x={text.x}
                y={text.y}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={text.vertical ? `rotate(-90 ${text.x} ${text.y})` : undefined}
                className={cn("text-[13px] font-medium", labelTone(severity))}
              >
                {ZONE_NAMES[zone]}
              </text>
            </g>
          );
        })}
        <rect
          x={22}
          y={284}
          width={116}
          height={30}
          rx={10}
          strokeWidth={1.5}
          strokeDasharray="4 3"
          className={cn(FILLS[under ?? "none"], zoneStroke(under))}
        />
        <text
          x={80}
          y={300}
          textAnchor="middle"
          dominantBaseline="middle"
          className={cn("text-[13px] font-medium", labelTone(under))}
        >
          {ZONE_NAMES.undercarriage}
        </text>
      </svg>
      <ul aria-label="Damage severity key" className="grid gap-1 text-xs text-ink-600">
        {LEGEND.map(({ key, label: text }) => (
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
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
