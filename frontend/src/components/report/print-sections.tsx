/** Body sections of the printable report (page 2 onwards). Server-safe; see print-parts.tsx. */
import {
  AlertTriangle,
  ArrowRight,
  CalendarOff,
  Lock,
  OctagonAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { CountryFlag } from "@/components/status/CountryFlag";
import { NoDataState } from "@/components/status/NoDataState";
import { ProviderStateLabel } from "@/components/status/ProviderStatusIndicator";
import type { FullReport } from "@/lib/api/schemas";
import { countryName, formatDate, formatDateTime, formatKm, formatMileage } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CountryHistoryTimeline, sortCountries } from "./CountryHistoryTimeline";
import { DamageDiagramStatic } from "./DamageDiagramStatic";
import { SOURCE_KINDS } from "./DataSourceCard";
import { ZONE_NAMES } from "./damage-zones";
import { IMPORT_EVENTS } from "./ImportHistoryTimeline";
import { LimitationsSection } from "./LimitationsSection";
import { MileageSparkline } from "./MileageSparkline";
import { sortReadings } from "./mileage-chart-utils";
import { OWNERSHIP_EVENTS } from "./OwnershipTimeline";
import { PrintCard, PrintSubheading, PrintTable, SourceLine, TD, TH } from "./print-parts";
import {
  ACCIDENT_SEVERITY,
  ANOMALY_READING_LABEL,
  ANOMALY_TITLES,
  anomalyDetail,
  CONFIDENCE_HELP,
  EVIDENCE_KIND,
  MILEAGE_CHART_CAPTION,
  MILEAGE_INNOCENT_EXPLANATION,
  mileageConfidenceText,
  NO_ACCIDENTS_TITLE,
  OWNERSHIP_NOT_SHARED_BODY,
  OWNERSHIP_NOT_SHARED_TITLE,
  OWNERSHIP_PRIVACY_NOTE,
  ownershipChangeText,
  serviceGapText,
  SOURCE_STATE_MEANINGS,
  UNCHECKED_SOURCE_NOTE,
  yesNo,
} from "./report-copy";
import {
  buildRoutes,
  byDateAscending,
  isDemoSource,
  isUnchecked,
  JOURNEY_EVENT_LABELS,
  newestFirst,
  NO_ROUTE_TEXT,
  serviceRows,
  sourceRecordsLabel,
  unconnectedCountries,
} from "./report-utils";

type Unavailable = { unavailableProviders: string[] };

/** The on-screen empty state, kept whole on one sheet. */
function Empty(props: Parameters<typeof NoDataState>[0]) {
  return (
    <div className="print-card">
      <NoDataState {...props} />
    </div>
  );
}

function Country({ code }: { code: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden="true" className="contents">
        <CountryFlag code={code} className="h-2.5 w-3.75" />
      </span>
      {countryName(code)}
    </span>
  );
}

function CountryChip({ code }: { code: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-border px-2 py-1 text-sm font-medium text-ink-900">
      <Country code={code} />
    </span>
  );
}

// Countries

export function PrintCountries({
  report,
  unavailableProviders,
}: { report: FullReport } & Unavailable) {
  const { countries, journey } = report;
  if (countries.length === 0 && journey.length === 0)
    return <Empty unavailableProviders={unavailableProviders} />;
  const routes = buildRoutes(journey);
  const others = unconnectedCountries(sortCountries(countries), journey);
  return (
    <>
      <PrintCard className="flex flex-col gap-3">
        <PrintSubheading>Evidenced journey</PrintSubheading>
        {routes.length === 0 && <p className="text-sm text-ink-600">{NO_ROUTE_TEXT}</p>}
        {routes.map((route, index) => (
          <ol
            key={index}
            aria-label="Evidenced route"
            className="flex flex-wrap items-center gap-x-2 gap-y-2"
          >
            <li>
              <CountryChip code={route[0]!.from} />
            </li>
            {route.map((hop, hopIndex) => (
              <li key={hopIndex} className="contents">
                <span className="flex items-center gap-2">
                  <span className="flex flex-col text-xs text-ink-900">
                    <span className="sr-only">
                      Evidenced move from {countryName(hop.from)} to {countryName(hop.to)}:
                    </span>
                    {hop.events.map((event) => (
                      <span
                        key={`${event.event}-${event.date}`}
                        className="tabular whitespace-nowrap"
                      >
                        {`${JOURNEY_EVENT_LABELS[event.event]} · ${formatDate(event.date)}`}
                      </span>
                    ))}
                  </span>
                  <ArrowRight aria-hidden="true" className="size-4 text-ink-600" />
                  <CountryChip code={hop.to} />
                </span>
              </li>
            ))}
          </ol>
        ))}
        {others.countries.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-ink-600">{others.title}</p>
            <ul className="flex flex-wrap gap-2">
              {others.countries.map((c) => (
                <li key={c.country}>
                  <CountryChip code={c.country} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </PrintCard>
      {countries.length > 0 && (
        <div className="flex flex-col gap-2">
          <PrintSubheading>Records by country</PrintSubheading>
          <CountryHistoryTimeline countries={countries} />
        </div>
      )}
    </>
  );
}

// Mileage

export function PrintMileage({
  mileage,
  unavailableProviders,
}: { mileage: FullReport["mileage"] } & Unavailable) {
  if (mileage.readings.length === 0) return <Empty unavailableProviders={unavailableProviders} />;
  const anomalyIds = new Set(mileage.anomalies.flatMap((a) => a.reading_ids));
  return (
    <>
      {mileage.anomalies.map((anomaly) => {
        const title = ANOMALY_TITLES[anomaly.type];
        const detail = anomalyDetail(anomaly.explanation, title);
        const involved = sortReadings(
          mileage.readings.filter((r) => anomaly.reading_ids.includes(r.id)),
        );
        return (
          <PrintCard
            key={anomaly.id}
            className="flex flex-col gap-2 border-warning/40 bg-warning-bg"
          >
            <p className="flex gap-2 text-sm font-semibold text-ink-900">
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
              {title}
            </p>
            {detail && <p className="text-sm text-ink-900">{detail}</p>}
            {involved.length > 0 && (
              <ul className="grid gap-2 @md:grid-cols-2">
                {involved.map((reading) => (
                  <li
                    key={reading.id}
                    className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-ink-900"
                  >
                    <span className="tabular block text-sm font-semibold">
                      {formatKm(reading.value_km)}
                    </span>
                    <span className="tabular">{formatDate(reading.date)}</span> ·{" "}
                    {countryName(reading.country)} · {reading.source.organization}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-ink-600">{MILEAGE_INNOCENT_EXPLANATION}</p>
          </PrintCard>
        );
      })}
      <div className="flex flex-col gap-0.5">
        <p className="text-sm text-ink-900">{mileageConfidenceText(mileage)}</p>
        <p className="text-xs text-ink-600">{CONFIDENCE_HELP}</p>
      </div>
      <figure className="print-card flex flex-col gap-1.5">
        <MileageSparkline readings={mileage.readings} anomalies={mileage.anomalies} />
        <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-600">
          <span>{MILEAGE_CHART_CAPTION}</span>
          {mileage.anomalies.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rotate-45 bg-warning" />
              {ANOMALY_READING_LABEL}
            </span>
          )}
        </figcaption>
      </figure>
      <PrintTable label="Mileage readings">
        <thead>
          <tr>
            <th scope="col" className={TH}>
              Date
            </th>
            <th scope="col" className={cn(TH, "text-right")}>
              Reading (original)
            </th>
            <th scope="col" className={cn(TH, "text-right")}>
              Kilometres
            </th>
            <th scope="col" className={TH}>
              Country
            </th>
            <th scope="col" className={TH}>
              Source
            </th>
          </tr>
        </thead>
        <tbody>
          {sortReadings(mileage.readings).map((reading) => {
            const anomaly = anomalyIds.has(reading.id);
            return (
              <tr key={reading.id} className={cn("print-row", anomaly && "bg-warning-bg")}>
                <th
                  scope="row"
                  className={cn(TD, "text-left font-normal", anomaly && "pl-2 first:pl-2")}
                >
                  <span className="tabular block font-medium text-ink-900">
                    {formatDate(reading.date)}
                  </span>
                  <span className="block text-xs text-ink-600">{reading.context}</span>
                </th>
                <td className={cn(TD, "tabular text-right whitespace-nowrap")}>
                  {formatMileage(reading.value, reading.unit)}
                </td>
                <td className={cn(TD, "text-right")}>
                  <span className="tabular block font-semibold whitespace-nowrap">
                    {formatKm(reading.value_km)}
                  </span>
                  {anomaly && (
                    <span className="mt-0.5 flex items-center justify-end gap-1 text-xs font-medium whitespace-nowrap text-warning">
                      <AlertTriangle aria-hidden="true" className="size-3" />
                      {ANOMALY_READING_LABEL}
                    </span>
                  )}
                </td>
                <td className={TD}>
                  <Country code={reading.country} />
                </td>
                <td className={TD}>
                  <SourceLine source={reading.source} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </PrintTable>
    </>
  );
}

// Accidents

export function PrintAccidents({
  accidents,
  unavailableProviders,
}: { accidents: FullReport["accidents"] } & Unavailable) {
  if (accidents.length === 0)
    return <Empty title={NO_ACCIDENTS_TITLE} unavailableProviders={unavailableProviders} />;
  return (
    <div className="grid items-start gap-4 @xl:grid-cols-[minmax(0,1fr)_11rem]">
      <div className="flex min-w-0 flex-col gap-3">
        {newestFirst(accidents).map((accident) => {
          const severity = ACCIDENT_SEVERITY[accident.severity];
          const kind = EVIDENCE_KIND[accident.evidence_kind];
          return (
            <PrintCard key={accident.id} className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-sm font-semibold text-ink-900">{accident.damage_category}</h3>
                  <p className="text-xs text-ink-600">
                    <span className="tabular font-medium text-ink-900">
                      {formatDate(accident.date)}
                    </span>{" "}
                    · <Country code={accident.country} />
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap",
                    severity.tone,
                  )}
                >
                  <severity.Icon aria-hidden="true" className="size-3.5" />
                  {severity.label}
                </span>
              </div>
              <p className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs font-medium text-ink-900">
                <kind.Icon aria-hidden="true" className="size-3.5" />
                {kind.label}
              </p>
              {accident.structural_damage === true && (
                <p className="flex items-center gap-1.5 text-sm font-semibold text-critical">
                  <OctagonAlert aria-hidden="true" className="size-4 shrink-0" />
                  Structural damage recorded
                </p>
              )}
              <p className="text-sm text-ink-900">{accident.description}</p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-ink-900">
                <div>
                  <dt className="inline">Structural damage: </dt>
                  <dd className="inline">{yesNo(accident.structural_damage)}</dd>
                </div>
                <div>
                  <dt className="inline">Airbags deployed: </dt>
                  <dd className="inline">{yesNo(accident.airbag_deployed)}</dd>
                </div>
                {accident.zones.length > 0 && (
                  <div className="col-span-2">
                    <dt className="inline">Damage areas: </dt>
                    <dd className="inline">
                      {accident.zones
                        .map(({ zone, severity: s }) => `${ZONE_NAMES[zone]} — ${s}`)
                        .join(", ")}
                    </dd>
                  </div>
                )}
                {accident.documents.length > 0 && (
                  <div className="col-span-2">
                    <dt className="inline">Evidence on file: </dt>
                    <dd className="inline">{accident.documents.map((d) => d.title).join(", ")}</dd>
                  </div>
                )}
              </dl>
              <SourceLine source={accident.source} className="border-t border-border pt-2" />
            </PrintCard>
          );
        })}
      </div>
      <PrintCard className="flex flex-col items-center gap-2">
        <p className="text-xs font-semibold text-ink-900">Damage areas</p>
        <DamageDiagramStatic zones={accidents.flatMap((a) => a.zones)} />
      </PrintCard>
    </div>
  );
}

// Ownership

function PrivacyNote() {
  return (
    <p className="print-card flex items-start gap-2 rounded-lg border border-border bg-neutral-bg px-3 py-2 text-sm text-ink-900">
      <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-neutral" />
      <span>{OWNERSHIP_PRIVACY_NOTE}</span>
    </p>
  );
}

export function PrintOwnership({
  ownership,
  unavailableProviders,
}: { ownership: FullReport["ownership"] } & Unavailable) {
  const { access, change_count: count, events } = ownership;
  if (access === "not_authorized") {
    return (
      <PrintCard className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <Lock aria-hidden="true" className="size-4 shrink-0 text-neutral" />
          {OWNERSHIP_NOT_SHARED_TITLE}
        </p>
        <p className="text-sm text-ink-900">{OWNERSHIP_NOT_SHARED_BODY}</p>
        <PrivacyNote />
      </PrintCard>
    );
  }
  if (events.length === 0 && !count) {
    return (
      <>
        <PrivacyNote />
        <Empty unavailableProviders={unavailableProviders} />
      </>
    );
  }
  return (
    <>
      {count !== null && (
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <Users aria-hidden="true" className="size-4 shrink-0" />
          {ownershipChangeText(count)}
        </p>
      )}
      <PrivacyNote />
      {events.length > 0 && (
        <PrintTable label="Ownership events">
          <thead>
            <tr>
              <th scope="col" className={TH}>
                Date
              </th>
              <th scope="col" className={TH}>
                Event
              </th>
              <th scope="col" className={TH}>
                Country
              </th>
              <th scope="col" className={TH}>
                Source
              </th>
            </tr>
          </thead>
          <tbody>
            {[...events].sort(byDateAscending).map((event) => (
              <tr key={event.id} className="print-row">
                <td className={cn(TD, "tabular font-medium whitespace-nowrap")}>
                  {formatDate(event.date)}
                </td>
                <td className={TD}>{OWNERSHIP_EVENTS[event.event].title}</td>
                <td className={TD}>
                  <Country code={event.country} />
                </td>
                <td className={TD}>
                  <SourceLine source={event.source} />
                </td>
              </tr>
            ))}
          </tbody>
        </PrintTable>
      )}
    </>
  );
}

// Service

export function PrintService({
  service,
  unavailableProviders,
}: { service: FullReport["service"] } & Unavailable) {
  if (service.records.length === 0) return <Empty unavailableProviders={unavailableProviders} />;
  return (
    <PrintTable label="Service records">
      <thead>
        <tr>
          <th scope="col" className={TH}>
            Date
          </th>
          <th scope="col" className={cn(TH, "text-right")}>
            Mileage
          </th>
          <th scope="col" className={TH}>
            Work done
          </th>
          <th scope="col" className={TH}>
            Workshop
          </th>
          <th scope="col" className={TH}>
            Source
          </th>
        </tr>
      </thead>
      <tbody>
        {serviceRows(service).map((row) =>
          row.kind === "gap" ? (
            <tr key={`gap-${row.gap.from}-${row.gap.to}`} className="print-row">
              <td colSpan={5} className={TD}>
                <p className="flex items-start gap-2 rounded-md border border-dashed border-ink-400 px-3 py-2 text-xs text-ink-600">
                  <CalendarOff aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                  <span>{serviceGapText(row.gap)}</span>
                </p>
              </td>
            </tr>
          ) : (
            <tr key={row.record.id} className="print-row">
              <td className={cn(TD, "tabular font-medium whitespace-nowrap")}>
                {formatDate(row.record.date)}
              </td>
              <td className={cn(TD, "tabular text-right whitespace-nowrap")}>
                {row.record.mileage_km === null ? (
                  <span className="text-ink-600">Not recorded</span>
                ) : (
                  formatKm(row.record.mileage_km)
                )}
              </td>
              <td className={TD}>
                <span className="block font-medium">{row.record.category}</span>
                <span className="block text-xs text-ink-600">
                  {row.record.parts_replaced.length === 0
                    ? "Parts replaced: none recorded"
                    : `Parts replaced: ${row.record.parts_replaced.join(", ")}`}
                </span>
              </td>
              <td className={TD}>
                <span className="block">{row.record.provider_name}</span>
                <span className="block text-xs text-ink-600">
                  {countryName(row.record.country)}
                </span>
              </td>
              <td className={TD}>
                <SourceLine source={row.record.source} />
              </td>
            </tr>
          ),
        )}
      </tbody>
    </PrintTable>
  );
}

// Import & export

export function PrintImportExport({
  events,
  unavailableProviders,
}: { events: FullReport["import_export"] } & Unavailable) {
  if (events.length === 0) return <Empty unavailableProviders={unavailableProviders} />;
  return (
    <PrintTable label="Import and export events">
      <thead>
        <tr>
          <th scope="col" className={TH}>
            Date
          </th>
          <th scope="col" className={TH}>
            Event
          </th>
          <th scope="col" className={TH}>
            Source
          </th>
        </tr>
      </thead>
      <tbody>
        {[...events].sort(byDateAscending).map((event) => (
          <tr key={event.id} className="print-row">
            <td className={cn(TD, "tabular font-medium whitespace-nowrap")}>
              {formatDate(event.date)}
            </td>
            <td className={TD}>
              <span className="block font-medium">{IMPORT_EVENTS[event.event].title}</span>
              <span className="block text-xs text-ink-600">
                <Country code={event.country} />
              </span>
              <span className="mt-0.5 block text-xs text-ink-900">{event.description}</span>
            </td>
            <td className={cn(TD, "w-[34%]")}>
              <SourceLine source={event.source} />
            </td>
          </tr>
        ))}
      </tbody>
    </PrintTable>
  );
}

// Sources and limitations

export function PrintSources({ report }: { report: FullReport }) {
  return (
    <>
      {report.sources.length === 0 ? (
        <Empty />
      ) : (
        <PrintTable label="Sources checked">
          <thead>
            <tr>
              <th scope="col" className={TH}>
                Source
              </th>
              <th scope="col" className={TH}>
                Type
              </th>
              <th scope="col" className={TH}>
                Result
              </th>
              <th scope="col" className={cn(TH, "text-right")}>
                Records
              </th>
              <th scope="col" className={TH}>
                Last retrieved
              </th>
            </tr>
          </thead>
          <tbody>
            {report.sources.map((source) => (
              <tr key={source.provider_id} className="print-row">
                <td className={TD}>
                  <span className="block font-medium">{source.organization}</span>
                  <span className="block text-xs text-ink-600">
                    <Country code={source.country} />
                    {isDemoSource(source) && <span className="text-demo"> · Demo source</span>}
                  </span>
                </td>
                <td className={cn(TD, "whitespace-nowrap")}>{SOURCE_KINDS[source.kind]}</td>
                <td className={TD}>
                  <ProviderStateLabel state={source.state} className="text-xs font-medium" />
                  {isUnchecked(source.state) && (
                    <span className="mt-1 block rounded bg-neutral-bg px-1.5 py-0.5 text-xs text-ink-900">
                      {UNCHECKED_SOURCE_NOTE}
                    </span>
                  )}
                </td>
                <td className={cn(TD, "tabular text-right")}>{sourceRecordsLabel(source)}</td>
                <td className={cn(TD, "tabular text-xs whitespace-nowrap")}>
                  {source.last_retrieved_at
                    ? formatDateTime(source.last_retrieved_at)
                    : "Not retrieved"}
                </td>
              </tr>
            ))}
          </tbody>
        </PrintTable>
      )}
      <PrintCard className="flex flex-col gap-2">
        <PrintSubheading>What source states mean</PrintSubheading>
        <ul className="grid gap-x-6 gap-y-1.5 @md:grid-cols-2">
          {SOURCE_STATE_MEANINGS.map(({ state, meaning }) => (
            <li key={state} className="flex flex-col">
              <ProviderStateLabel state={state} className="text-xs font-medium" />
              <span className="text-xs text-ink-600">{meaning}</span>
            </li>
          ))}
        </ul>
      </PrintCard>
      <div className="print-card">
        <LimitationsSection limitations={report.limitations} />
      </div>
    </>
  );
}
