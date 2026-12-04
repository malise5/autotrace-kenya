import type { LucideIcon } from "lucide-react";
import { CountryFlag } from "@/components/status/CountryFlag";
import { VerificationBadge } from "@/components/status/VerificationBadge";
import type { EvidenceDocument, SourceRef } from "@/lib/api/schemas";
import { countryName, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EvidenceThumbnails } from "./EvidenceThumbnails";
import { SourceButton } from "./SourceButton";

export interface TimelineEvent {
  id: string;
  /** Machine value of the event type, exposed as `data-event` for styling and tests. */
  type: string;
  icon: LucideIcon;
  title: string;
  /** Names the record for the Source button, e.g. "the ownership transfer"; the date is appended. */
  noun: string;
  date: string;
  country: string;
  description?: string;
  documents?: EvidenceDocument[];
  source: SourceRef;
}

export interface EventTimelineProps {
  /** Accessible name of the list, e.g. "Ownership events". */
  label: string;
  /** Events in the order they should be read. */
  events: readonly TimelineEvent[];
  className?: string;
}

/** A vertical rail of dated events, each with its country, evidence and source. */
export function EventTimeline({ label, events, className }: EventTimelineProps) {
  return (
    <ol aria-label={label} className={cn("flex flex-col", className)}>
      {events.map((event) => {
        const date = formatDate(event.date);
        const Icon = event.icon;
        return (
          <li
            key={event.id}
            data-event={event.type}
            className={cn(
              "relative flex gap-3 pb-3 last:pb-0 sm:gap-4",
              // The rail joins each icon to the next; the last event has nothing below it.
              "before:absolute before:top-12 before:bottom-0 before:left-4 before:w-px before:-translate-x-1/2 before:bg-border last:before:hidden",
            )}
          >
            <span className="mt-3 flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-navy-900 shadow-card">
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-xl border border-border bg-surface p-4 shadow-card">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h4 className="text-base font-semibold text-navy-900">{event.title}</h4>
                <span className="tabular text-sm font-medium text-ink-900">{date}</span>
              </div>
              <div className="flex flex-col gap-0.5 text-sm text-ink-600">
                <p className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="contents">
                    <CountryFlag code={event.country} className="h-3 w-4.5" />
                  </span>
                  {countryName(event.country)}
                </p>
                <p className="break-words">{event.source.organization}</p>
              </div>
              {event.description && <p className="text-sm text-ink-900">{event.description}</p>}
              {event.documents && (
                <EvidenceThumbnails
                  source={event.source}
                  documents={event.documents}
                  context={`${event.noun} on ${date}`}
                />
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <SourceButton
                  source={event.source}
                  documents={event.documents}
                  context={`${event.noun} on ${date}`}
                />
                <VerificationBadge status={event.source.verification_status} size="sm" />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
