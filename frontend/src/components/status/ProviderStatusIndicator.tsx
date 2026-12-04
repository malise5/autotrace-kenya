import {
  CheckCircle2,
  CircleSlash,
  Clock,
  Loader2,
  MinusCircle,
  TimerOff,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import type { ProviderState, SearchProvider, VehicleReport } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { CountryFlag } from "./CountryFlag";

type Provider = SearchProvider | VehicleReport["sources"][number];

// Spec section 12: a source that could not be checked is neutral status, not a warning about the vehicle.
const CONFIG: Record<
  ProviderState,
  { label: string; Icon: LucideIcon; tone: string; spin?: boolean }
> = {
  pending: { label: "Waiting", Icon: Clock, tone: "text-neutral" },
  querying: { label: "Querying", Icon: Loader2, tone: "text-neutral", spin: true },
  completed: { label: "Completed", Icon: CheckCircle2, tone: "text-verified" },
  no_records: { label: "No records", Icon: MinusCircle, tone: "text-neutral" },
  unavailable: { label: "Unavailable", Icon: WifiOff, tone: "text-neutral" },
  timed_out: { label: "Timed out", Icon: TimerOff, tone: "text-neutral" },
  not_applicable: { label: "Not applicable", Icon: CircleSlash, tone: "text-neutral" },
};

function details(provider: Provider) {
  if ("name" in provider) {
    return { name: provider.name, count: provider.records_found, message: provider.message };
  }
  return { name: provider.organization, count: provider.records_contributed, message: undefined };
}

/** Icon and label for a provider state, for layouts that show the provider's name themselves. */
export function ProviderStateLabel({
  state,
  className,
}: {
  state: ProviderState;
  className?: string;
}) {
  const { label, Icon, tone, spin } = CONFIG[state];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", tone, className)}>
      <Icon
        aria-hidden="true"
        className={cn("size-4 shrink-0", spin && "animate-spin motion-reduce:animate-none")}
      />
      <span>{label}</span>
    </span>
  );
}

export function ProviderStatusIndicator({ provider }: { provider: Provider }) {
  const { name, count, message } = details(provider);
  return (
    <div className="flex items-start gap-3">
      <CountryFlag code={provider.country} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink-900">{name}</p>
        <p className="flex items-center gap-1.5 text-sm">
          <ProviderStateLabel state={provider.state} />
          {count !== undefined && provider.state === "completed" && (
            <span className="text-ink-600">
              · {count} {count === 1 ? "record" : "records"}
            </span>
          )}
        </p>
        {message && <p className="text-sm text-ink-600">{message}</p>}
      </div>
    </div>
  );
}
