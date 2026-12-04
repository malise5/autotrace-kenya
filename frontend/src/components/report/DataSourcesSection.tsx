import { NoDataState } from "@/components/status/NoDataState";
import { ProviderStateLabel } from "@/components/status/ProviderStatusIndicator";
import { DataSourceCard, type ReportSource } from "./DataSourceCard";
import { SOURCE_STATE_MEANINGS } from "./report-copy";

export interface DataSourcesSectionProps {
  sources: readonly ReportSource[];
}

/** Every provider checked for the report, in the order the API lists them, plus a key to their states. */
export function DataSourcesSection({ sources }: DataSourcesSectionProps) {
  if (sources.length === 0) return <NoDataState />;
  return (
    <div className="flex flex-col gap-4">
      <h3 className="sr-only">Sources checked</h3>
      <ul aria-label="Sources checked" className="grid gap-3 sm:grid-cols-2">
        {sources.map((source) => (
          <li key={source.provider_id}>
            <DataSourceCard source={source} />
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6">
        <h3 className="text-base font-semibold text-navy-900">What source states mean</h3>
        <ul aria-label="What source states mean" className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {SOURCE_STATE_MEANINGS.map(({ state, meaning }) => (
            <li key={state} className="flex flex-col gap-0.5">
              <ProviderStateLabel state={state} className="font-medium" />
              <span className="text-sm text-ink-600">{meaning}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
