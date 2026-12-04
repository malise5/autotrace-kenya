import { Inbox } from "lucide-react";

export function NoDataState({
  title,
  unavailableProviders = [],
}: {
  title?: string;
  unavailableProviders?: string[];
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-surface px-6 py-8 text-center">
      <Inbox aria-hidden="true" className="size-6 text-ink-400" />
      {title && <p className="text-base font-semibold text-ink-900">{title}</p>}
      <p className="text-sm text-ink-900">No historical records available from this source.</p>
      <p className="text-sm text-ink-600">
        Missing records do not prove that an event never occurred.
      </p>
      {unavailableProviders.length > 0 && (
        <p className="text-sm font-medium text-neutral">
          Not checked: {unavailableProviders.join(", ")} did not respond.
        </p>
      )}
    </div>
  );
}
