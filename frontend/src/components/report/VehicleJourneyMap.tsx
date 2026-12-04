"use client";

import { ArrowDown, ArrowRight } from "lucide-react";
import { useId } from "react";
import { CountryFlag } from "@/components/status/CountryFlag";
import type { FullReport } from "@/lib/api/schemas";
import { countryName, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { sortCountries } from "./CountryHistoryTimeline";
import {
  buildRoutes,
  JOURNEY_EVENT_LABELS,
  NO_ROUTE_TEXT,
  unconnectedCountries,
  type JourneyHop as Hop,
} from "./report-utils";
import { SourceButton } from "./SourceButton";

type JourneyLeg = FullReport["journey"][number];

export interface VehicleJourneyMapProps {
  countries: readonly FullReport["countries"][number][];
  journey: readonly JourneyLeg[];
  className?: string;
}

function CountryChip({ code }: { code: string }) {
  return (
    <span className="inline-flex h-10 w-fit shrink-0 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-ink-900">
      <span aria-hidden="true" className="contents">
        <CountryFlag code={code} />
      </span>
      {countryName(code)}
    </span>
  );
}

function HopArrow({ hop }: { hop: Hop }) {
  const from = countryName(hop.from);
  const to = countryName(hop.to);
  return (
    <li
      data-kind="move"
      className="flex min-w-0 gap-3 py-1 pl-[18px] sm:flex-1 sm:flex-col sm:gap-1.5 sm:px-3 sm:py-0 sm:pl-3"
    >
      {/* The connector: a vertical line on phones, a horizontal one centred on the chips above `sm`. */}
      <span aria-hidden="true" className="flex shrink-0 flex-col items-center sm:h-10 sm:flex-row">
        <span className="min-h-6 w-px flex-1 bg-ink-400 sm:h-px sm:min-h-0 sm:w-auto" />
        <ArrowDown className="-mt-1 size-4 text-ink-600 sm:hidden" />
        <ArrowRight className="-ml-1 hidden size-4 text-ink-600 sm:block" />
      </span>
      <div className="flex min-w-0 flex-col gap-1 py-1 sm:items-center sm:py-0">
        <span className="sr-only">
          Evidenced move from {from} to {to}:
        </span>
        <ul className="flex flex-col gap-1">
          {hop.events.map((event) => {
            const label = `${JOURNEY_EVENT_LABELS[event.event]} · ${formatDate(event.date)}`;
            return (
              <li
                key={`${event.event}-${event.date}-${event.source.source_record_id}`}
                className="flex items-center gap-2"
              >
                <span className="tabular text-sm font-medium text-ink-900">{label}</span>
                <SourceButton
                  source={event.source}
                  context={`the ${event.event} on ${formatDate(event.date)}`}
                  className="h-7"
                />
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}

/**
 * Horizontal strip of countries joined only by evidenced export and import events. Countries
 * with records but no such event are listed apart, unconnected, so no route is ever implied.
 */
export function VehicleJourneyMap({ countries, journey, className }: VehicleJourneyMapProps) {
  const othersId = useId();
  const routes = buildRoutes(journey);
  const { countries: others, title: othersTitle } = unconnectedCountries(
    sortCountries(countries),
    journey,
  );

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6",
        className,
      )}
    >
      {routes.length > 0 ? (
        routes.map((route, index) => (
          <ol
            key={index}
            aria-label="Evidenced route"
            className="flex flex-col items-start sm:flex-row sm:items-start"
          >
            <li data-kind="country">
              <CountryChip code={route[0]!.from} />
            </li>
            {route.map((hop, hopIndex) => (
              <HopRow key={hopIndex} hop={hop} />
            ))}
          </ol>
        ))
      ) : (
        <p className="text-sm text-ink-600">{NO_ROUTE_TEXT}</p>
      )}

      {others.length > 0 && (
        <div
          className={cn("flex flex-col gap-2", routes.length > 0 && "border-t border-border pt-4")}
        >
          <h4 id={othersId} className="text-sm font-medium text-ink-600">
            {othersTitle}
          </h4>
          <ul aria-labelledby={othersId} className="flex flex-wrap gap-2">
            {others.map((country) => (
              <li key={country.country}>
                <CountryChip code={country.country} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function HopRow({ hop }: { hop: Hop }) {
  return (
    <>
      <HopArrow hop={hop} />
      <li data-kind="country">
        <CountryChip code={hop.to} />
      </li>
    </>
  );
}
