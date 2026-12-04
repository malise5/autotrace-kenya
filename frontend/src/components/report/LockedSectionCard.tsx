import { Lock, type LucideIcon } from "lucide-react";
import { NOT_AVAILABLE } from "./report-copy";

/** What a count measures, singular and plural, so a card never implies a number it does not mean. */
export interface CountUnit {
  one: string;
  many: string;
}

export const RECORDS_FOUND: CountUnit = { one: "record found", many: "records found" };

export interface LockedSectionCardProps {
  title: string;
  /**
   * Count from connected sources. `null` when the source did not share it (not available);
   * omitted when the preview carries no count for this section at all.
   */
  count?: number | null;
  /** Names what `count` counts. Defaults to records found. */
  unit?: CountUnit;
  icon: LucideIcon;
}

export function lockedCountLine(
  count: number | null | undefined,
  unit: CountUnit = RECORDS_FOUND,
): string {
  if (count === undefined) return "Included in the full report";
  if (count === null) return NOT_AVAILABLE;
  if (count === 0) return "No records found in connected sources";
  return `${count} ${count === 1 ? unit.one : unit.many}`;
}

/** A report section whose records exist but are hidden until the report is unlocked. Not interactive. */
export function LockedSectionCard({ title, count, unit, icon: Icon }: LockedSectionCardProps) {
  return (
    <li className="flex items-center gap-4 rounded-xl border border-border bg-neutral-bg p-4">
      <Icon aria-hidden="true" className="size-6 shrink-0 text-ink-600" />
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold text-ink-900">{title}</h3>
        <p className="text-sm text-ink-600">{lockedCountLine(count, unit)}</p>
      </div>
      <Lock aria-hidden="true" className="size-4 shrink-0 text-ink-600" />
      <span className="sr-only">Locked until you unlock the full report</span>
    </li>
  );
}
