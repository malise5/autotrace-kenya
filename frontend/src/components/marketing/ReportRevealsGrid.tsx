import {
  CarFront,
  Database,
  Gauge,
  Globe2,
  Scale,
  Ship,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { SECTION_DESCRIPTIONS, SECTION_TITLES } from "@/components/report/section-status";
import type { SectionKey } from "@/lib/api/schemas";

/** Report sections as they appear in a report, with the icons the report uses where it has one. */
const TILES: readonly { key: SectionKey; Icon: LucideIcon }[] = [
  { key: "countries", Icon: Globe2 },
  { key: "mileage", Icon: Gauge },
  { key: "accidents", Icon: CarFront },
  { key: "ownership", Icon: Users },
  { key: "service", Icon: Wrench },
  { key: "import_export", Icon: Ship },
  { key: "risk", Icon: Scale },
  { key: "sources", Icon: Database },
];

/** One ruled sheet of eight cells, like the contents page of an inspection report. */
export function ReportRevealsGrid() {
  return (
    <ul className="grid gap-px overflow-hidden rounded-xl border border-border bg-border shadow-card sm:grid-cols-2 lg:grid-cols-4 [&>li]:bg-surface">
      {TILES.map(({ key, Icon }) => (
        <li key={key} className="flex gap-4 p-5 sm:flex-col sm:gap-3 lg:p-6">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-canvas text-navy-900">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="flex flex-col gap-1 sm:gap-2">
            <h3 className="text-base font-semibold text-navy-900">{SECTION_TITLES[key]}</h3>
            <p className="text-sm leading-relaxed text-ink-600">{SECTION_DESCRIPTIONS[key]}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
