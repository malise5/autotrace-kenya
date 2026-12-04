import { FlaskConical } from "lucide-react";
import type { ReactNode } from "react";
import { CountryFlag } from "@/components/status/CountryFlag";
import { ProviderStateLabel } from "@/components/status/ProviderStatusIndicator";
import type { FullReport } from "@/lib/api/schemas";
import { countryName, formatDateTime } from "@/lib/format";
import { UNCHECKED_SOURCE_NOTE } from "./report-copy";
import { isDemoSource, isUnchecked, sourceRecordsLabel } from "./report-utils";

export type ReportSource = FullReport["sources"][number];

export const SOURCE_KINDS: Readonly<Record<ReportSource["kind"], string>> = {
  api: "API",
  file_import: "File import",
  manual: "Manual record",
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs font-medium text-ink-600">{label}</dt>
      <dd className="tabular text-sm text-ink-900">{children}</dd>
    </div>
  );
}

export interface DataSourceCardProps {
  source: ReportSource;
}

/** One provider checked for the report: who it is, how it was queried and what it returned. */
export function DataSourceCard({ source }: DataSourceCardProps) {
  const headingId = `source-${source.provider_id}`;
  return (
    <article
      aria-labelledby={headingId}
      className="flex h-full flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card"
    >
      <header className="flex flex-col gap-2">
        <h4 id={headingId} className="text-base font-semibold break-words text-navy-900">
          {source.organization}
        </h4>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ProviderStateLabel state={source.state} className="font-medium" />
          {isDemoSource(source) && (
            <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-demo-bg px-2 text-xs font-medium text-demo">
              <FlaskConical aria-hidden="true" className="size-3.5" />
              Demo source
            </span>
          )}
        </div>
      </header>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Field label="Country">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="contents">
              <CountryFlag code={source.country} className="h-3 w-4.5" />
            </span>
            {countryName(source.country)}
          </span>
        </Field>
        <Field label="Type">{SOURCE_KINDS[source.kind]}</Field>
        <Field label="Records contributed">{sourceRecordsLabel(source)}</Field>
        <Field label="Last retrieved">
          {source.last_retrieved_at ? formatDateTime(source.last_retrieved_at) : "Not retrieved"}
        </Field>
      </dl>
      {isUnchecked(source.state) && (
        <p className="mt-auto rounded-lg bg-neutral-bg px-3 py-2 text-sm text-ink-900">
          {UNCHECKED_SOURCE_NOTE}
        </p>
      )}
    </article>
  );
}
