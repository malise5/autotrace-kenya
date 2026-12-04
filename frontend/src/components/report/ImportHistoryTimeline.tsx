import {
  Anchor,
  BadgeCheck,
  ClipboardCheck,
  FileCheck,
  Gavel,
  ShieldCheck,
  Ship,
  type LucideIcon,
} from "lucide-react";
import { NoDataState } from "@/components/status/NoDataState";
import type { FullReport } from "@/lib/api/schemas";
import { EventTimeline, type TimelineEvent } from "./EventTimeline";
import { byDateAscending } from "./report-utils";

type ImportEvent = FullReport["import_export"][number];

export const IMPORT_EVENTS: Readonly<
  Record<ImportEvent["event"], { icon: LucideIcon; title: string; noun: string }>
> = {
  auction: { icon: Gavel, title: "Auction", noun: "the auction" },
  export_certificate: {
    icon: FileCheck,
    title: "Export certificate",
    noun: "the export certificate",
  },
  shipment: { icon: Ship, title: "Shipment", noun: "the shipment" },
  arrival: { icon: Anchor, title: "Port arrival", noun: "the port arrival" },
  pre_export_inspection: {
    icon: ClipboardCheck,
    title: "Pre-export inspection",
    noun: "the pre-export inspection",
  },
  kenya_inspection: {
    icon: ShieldCheck,
    title: "Kenya import inspection",
    noun: "the Kenya import inspection",
  },
  kenya_registration: {
    icon: BadgeCheck,
    title: "Kenya registration",
    noun: "the Kenya registration",
  },
};

export interface ImportHistoryTimelineProps {
  events: readonly ImportEvent[];
  /** Sources that could not be checked, named in the empty state. */
  unavailableProviders?: string[];
}

/** Auction to registration, oldest first. Events sharing a date keep the order the API sent. */
export function ImportHistoryTimeline({
  events,
  unavailableProviders,
}: ImportHistoryTimelineProps) {
  if (events.length === 0) return <NoDataState unavailableProviders={unavailableProviders} />;
  const items: TimelineEvent[] = [...events].sort(byDateAscending).map((event) => ({
    id: event.id,
    type: event.event,
    ...IMPORT_EVENTS[event.event],
    date: event.date,
    country: event.country,
    description: event.description,
    documents: event.documents,
    source: event.source,
  }));
  return (
    <>
      <h3 className="sr-only">Import and export events</h3>
      <EventTimeline label="Import and export events" events={items} />
    </>
  );
}
