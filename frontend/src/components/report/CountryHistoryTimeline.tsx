import { CalendarRange } from "lucide-react";
import { CountryFlag } from "@/components/status/CountryFlag";
import type { FullReport } from "@/lib/api/schemas";
import { countryName, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SECTION_TITLES } from "./section-status";

export type CountrySummary = FullReport["countries"][number];

export interface CountryHistoryTimelineProps {
  countries: readonly CountrySummary[];
  className?: string;
}

/** Earliest first; countries without dated records go last, in the order the API sent them. */
export function sortCountries(countries: readonly CountrySummary[]): CountrySummary[] {
  return [...countries].sort((a, b) => {
    if (a.earliest_event === b.earliest_event) return 0;
    if (a.earliest_event === null) return 1;
    if (b.earliest_event === null) return -1;
    return a.earliest_event < b.earliest_event ? -1 : 1;
  });
}

function dateRange({ earliest_event: earliest, latest_event: latest }: CountrySummary): string {
  if (earliest && latest) {
    return earliest === latest
      ? formatDate(earliest)
      : `${formatDate(earliest)} – ${formatDate(latest)}`;
  }
  const only = earliest ?? latest;
  return only ? formatDate(only) : "Dates not recorded";
}

/** One card per country where records about the vehicle exist. Says nothing about how it moved. */
export function CountryHistoryTimeline({ countries, className }: CountryHistoryTimelineProps) {
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {sortCountries(countries).map((country) => {
        const name = countryName(country.country);
        return (
          <li key={country.country}>
            <article
              aria-labelledby={`country-${country.country}`}
              className="flex h-full flex-col gap-3 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6"
            >
              <header className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden="true" className="contents">
                    <CountryFlag code={country.country} className="h-5 w-7.5" />
                  </span>
                  <h4
                    id={`country-${country.country}`}
                    className="truncate text-base font-semibold text-navy-900"
                  >
                    {name}
                  </h4>
                </div>
                <span className="tabular shrink-0 text-sm text-ink-600">
                  <span className="font-semibold text-ink-900">{country.records}</span>{" "}
                  {country.records === 1 ? "record" : "records"}
                </span>
              </header>
              <p className="tabular flex items-center gap-2 text-sm text-ink-600">
                <CalendarRange aria-hidden="true" className="size-4 shrink-0 text-ink-400" />
                <span className="sr-only">Records dated </span>
                {dateRange(country)}
              </p>
              {country.record_types.length > 0 && (
                <ul
                  aria-label={`Record types in ${name}`}
                  className="mt-auto flex flex-wrap gap-1.5"
                >
                  {country.record_types.map((type) => (
                    <li
                      key={type}
                      className="rounded-md border border-border bg-canvas px-2 py-0.5 text-xs font-medium text-ink-600"
                    >
                      {SECTION_TITLES[type]}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}
