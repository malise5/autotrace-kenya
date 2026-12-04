import {
  ArrowLeftRight,
  BadgeCheck,
  Lock,
  LogOut,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { NoDataState } from "@/components/status/NoDataState";
import type { FullReport } from "@/lib/api/schemas";
import { EventTimeline, type TimelineEvent } from "./EventTimeline";
import {
  OWNERSHIP_NOT_SHARED_BODY,
  OWNERSHIP_NOT_SHARED_TITLE,
  OWNERSHIP_PRIVACY_NOTE,
  ownershipChangeText,
} from "./report-copy";
import { byDateAscending } from "./report-utils";

type Ownership = FullReport["ownership"];
type OwnershipEvent = Ownership["events"][number];

export const OWNERSHIP_EVENTS: Readonly<
  Record<OwnershipEvent["event"], { icon: LucideIcon; title: string; noun: string }>
> = {
  first_registration: {
    icon: BadgeCheck,
    title: "First registration",
    noun: "the first registration",
  },
  transfer: { icon: ArrowLeftRight, title: "Ownership transfer", noun: "the ownership transfer" },
  export_deregistration: {
    icon: LogOut,
    title: "Deregistered for export",
    noun: "the export deregistration",
  },
  import_registration: {
    icon: BadgeCheck,
    title: "Registered after import",
    noun: "the import registration",
  },
};

function PrivacyNote() {
  return (
    <p className="flex items-start gap-2.5 rounded-lg border border-border bg-neutral-bg px-4 py-3 text-sm text-ink-900">
      <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-neutral" />
      <span>{OWNERSHIP_PRIVACY_NOTE}</span>
    </p>
  );
}

/**
 * Withheld, not missing: the provider holds records it did not authorise sharing, so an empty
 * state (or a list of unreachable sources) would misdescribe it.
 */
function NotSharedCard() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6">
      <h3 className="flex items-center gap-2 text-base font-semibold text-navy-900">
        <Lock aria-hidden="true" className="size-4.5 shrink-0 text-neutral" />
        {OWNERSHIP_NOT_SHARED_TITLE}
      </h3>
      <p className="text-sm text-ink-900">{OWNERSHIP_NOT_SHARED_BODY}</p>
      <PrivacyNote />
    </div>
  );
}

function ChangeCount({ count }: { count: number }) {
  return (
    <p className="flex items-center gap-2.5 text-base text-ink-900">
      <Users aria-hidden="true" className="size-5 shrink-0 text-navy-900" />
      <span className="tabular font-semibold">{ownershipChangeText(count)}</span>
    </p>
  );
}

export interface OwnershipTimelineProps {
  ownership: Ownership;
  /** Sources that could not be checked, named in the empty state. */
  unavailableProviders?: string[];
}

/**
 * Registration and transfer events with dates and countries only. Previous owners are never
 * identified: the API carries no personal data, and withheld detail is explained, not hidden.
 */
export function OwnershipTimeline({ ownership, unavailableProviders }: OwnershipTimelineProps) {
  const { access, change_count: count, events } = ownership;

  if (access === "not_authorized") return <NotSharedCard />;

  if (events.length === 0 && !count) {
    return (
      <div className="flex flex-col gap-3">
        <PrivacyNote />
        <NoDataState unavailableProviders={unavailableProviders} />
      </div>
    );
  }

  const items: TimelineEvent[] = [...events].sort(byDateAscending).map((event) => ({
    id: event.id,
    type: event.event,
    ...OWNERSHIP_EVENTS[event.event],
    date: event.date,
    country: event.country,
    source: event.source,
  }));

  return (
    <div className="flex flex-col gap-4">
      {count !== null && <ChangeCount count={count} />}
      <PrivacyNote />
      {items.length > 0 && (
        <>
          <h3 className="sr-only">Ownership events</h3>
          <EventTimeline label="Ownership events" events={items} />
        </>
      )}
    </div>
  );
}
