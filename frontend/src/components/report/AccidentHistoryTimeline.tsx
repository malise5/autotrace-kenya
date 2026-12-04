"use client";

import { OctagonAlert, X } from "lucide-react";
import { useId, useState } from "react";
import { CountryFlag } from "@/components/status/CountryFlag";
import { NoDataState } from "@/components/status/NoDataState";
import { VerificationBadge } from "@/components/status/VerificationBadge";
import { Button } from "@/components/ui/button";
import type { FullReport } from "@/lib/api/schemas";
import { countryName, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AccidentDamageDiagram } from "./AccidentDamageDiagram";
import { ZONE_NAMES, type Zone } from "./damage-zones";
import { EvidenceThumbnails } from "./EvidenceThumbnails";
import { ACCIDENT_SEVERITY, EVIDENCE_KIND, NO_ACCIDENTS_TITLE, yesNo } from "./report-copy";
import { newestFirst } from "./report-utils";
import { SourceButton } from "./SourceButton";

type Accident = FullReport["accidents"][number];

function SeverityBadge({ severity }: { severity: Accident["severity"] }) {
  const { label, Icon, tone } = ACCIDENT_SEVERITY[severity];
  return (
    <span
      className={cn(
        "inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap [&>svg]:size-3.5",
        tone,
      )}
    >
      <Icon aria-hidden="true" />
      {label}
    </span>
  );
}

function AccidentCard({ accident }: { accident: Accident }) {
  const date = formatDate(accident.date);
  const context = `the ${date} ${accident.damage_category.toLowerCase()} record`;
  const headingId = `accident-${accident.id}`;
  const kind = EVIDENCE_KIND[accident.evidence_kind];
  return (
    <article
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h4 id={headingId} className="text-base font-semibold text-navy-900">
            {accident.damage_category}
          </h4>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-600">
            <span className="tabular font-medium text-ink-900">{date}</span>
            <span aria-hidden="true" className="text-ink-400">
              ·
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="contents">
                <CountryFlag code={accident.country} className="h-3 w-4.5" />
              </span>
              {countryName(accident.country)}
            </span>
          </p>
        </div>
        <SeverityBadge severity={accident.severity} />
      </header>

      <p className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border bg-canvas px-2 py-1 text-xs font-medium text-ink-900">
        <kind.Icon aria-hidden="true" className="size-3.5 text-navy-900" />
        {kind.label}
      </p>

      {accident.structural_damage === true && (
        <p className="flex items-center gap-2 rounded-lg bg-critical-bg px-3 py-2 text-sm font-semibold text-critical">
          <OctagonAlert aria-hidden="true" className="size-4 shrink-0" />
          Structural damage recorded
        </p>
      )}

      <p className="text-sm text-ink-900">{accident.description}</p>

      <div className="grid gap-x-6 gap-y-2 text-sm text-ink-900 sm:grid-cols-2">
        <p>{`Structural damage: ${yesNo(accident.structural_damage)}`}</p>
        <p>{`Airbags deployed: ${yesNo(accident.airbag_deployed)}`}</p>
      </div>

      {accident.zones.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-600">Damage areas</span>
          <ul
            aria-label={`Damage areas of the ${date} accident`}
            className="flex flex-wrap gap-1.5"
          >
            {accident.zones.map(({ zone, severity }) => (
              <li
                key={zone}
                className="rounded-md border border-border bg-canvas px-2 py-0.5 text-xs font-medium text-ink-600"
              >
                {`${ZONE_NAMES[zone]} — ${severity}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      {accident.documents.length > 0 && (
        <EvidenceThumbnails
          source={accident.source}
          documents={accident.documents}
          context={context}
        />
      )}

      <footer className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <SourceButton source={accident.source} documents={accident.documents} context={context} />
        <VerificationBadge status={accident.source.verification_status} size="sm" />
      </footer>
    </article>
  );
}

export interface AccidentHistoryTimelineProps {
  accidents: readonly Accident[];
  /** Sources that could not be checked, named in the empty state. */
  unavailableProviders?: string[];
}

/**
 * Accident and damage records, newest first, beside a diagram of every damaged zone. Pressing a
 * zone shows only the records that touched it.
 */
export function AccidentHistoryTimeline({
  accidents,
  unavailableProviders,
}: AccidentHistoryTimelineProps) {
  const [selected, setSelected] = useState<Zone | null>(null);
  const panelLabelId = useId();

  if (accidents.length === 0) {
    return <NoDataState title={NO_ACCIDENTS_TITLE} unavailableProviders={unavailableProviders} />;
  }

  const sorted = newestFirst(accidents);
  const visible = selected
    ? sorted.filter((a) => a.zones.some((z) => z.zone === selected))
    : sorted;
  const zoneName = selected ? ZONE_NAMES[selected].toLowerCase() : "";

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_224px] lg:items-start">
      {/* A filter control, not a heading over the cards: labelled as a group so the outline stays Accidents › Accident records › each card. */}
      <div
        role="group"
        aria-labelledby={panelLabelId}
        className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5 shadow-card lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1"
      >
        <div className="flex flex-col gap-1">
          <p id={panelLabelId} className="text-sm font-semibold text-navy-900">
            Damage areas
          </p>
          <p className="text-xs text-ink-600">
            Select an area to show only the records that mention it.
          </p>
        </div>
        <AccidentDamageDiagram
          zones={accidents.flatMap((a) => a.zones)}
          selectedZone={selected}
          onSelect={setSelected}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-1">
        <h3 className="sr-only">Accident records</h3>
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-bg px-3 py-2 text-sm text-ink-900",
            !selected && "sr-only",
          )}
        >
          {/* Always mounted so the change of filter is announced. */}
          <p role="status">
            {selected &&
              (visible.length === 0
                ? `No accident records mention the ${zoneName}.`
                : `Showing ${visible.length} of ${sorted.length} ${sorted.length === 1 ? "accident" : "accidents"} affecting the ${zoneName}.`)}
          </p>
          {selected && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelected(null)}
              className="h-8 gap-1.5 px-2.5 text-xs"
            >
              <X aria-hidden="true" />
              Show all accidents
            </Button>
          )}
        </div>
        {visible.map((accident) => (
          <AccidentCard key={accident.id} accident={accident} />
        ))}
      </div>
    </div>
  );
}
