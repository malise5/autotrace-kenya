export interface LimitationsSectionProps {
  limitations: readonly string[];
}

/** What this report cannot tell the reader. Always expanded: it qualifies everything above it. */
export function LimitationsSection({ limitations }: LimitationsSectionProps) {
  if (limitations.length === 0) return null;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6">
      <h3 className="text-base font-semibold text-navy-900">Limitations of this report</h3>
      <ul
        aria-label="Limitations of this report"
        className="flex list-disc flex-col gap-2 pl-5 text-sm text-ink-900 marker:text-ink-400"
      >
        {limitations.map((limitation) => (
          <li key={limitation}>{limitation}</li>
        ))}
      </ul>
    </div>
  );
}
