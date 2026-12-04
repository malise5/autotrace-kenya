/**
 * Building blocks of the printable report. Server-safe: no hooks, no event handlers, nothing that
 * needs the browser, so the print view renders completely on the server.
 */
import {
  CheckCircle2,
  MinusCircle,
  OctagonAlert,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { VerificationBadge } from "@/components/status/VerificationBadge";
import type { SectionKey, SourceRef } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import {
  SECTION_DESCRIPTIONS,
  SECTION_TITLES,
  sectionStatusLabel,
  type SectionStatus,
} from "./section-status";

const STATUS_TAG: Readonly<Record<SectionStatus, { Icon: LucideIcon; tone: string }>> = {
  critical: { Icon: OctagonAlert, tone: "text-critical" },
  warning: { Icon: TriangleAlert, tone: "text-warning" },
  ok: { Icon: CheckCircle2, tone: "text-verified" },
  empty: { Icon: MinusCircle, tone: "text-neutral" },
};

/** The section's status as icon plus words, matching the dots in the on-screen navigation. */
function StatusTag({ sectionKey, status }: { sectionKey: SectionKey; status: SectionStatus }) {
  const { Icon, tone } = STATUS_TAG[status];
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", tone)}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {sectionStatusLabel(sectionKey, status)}
    </span>
  );
}

export const printHeadingId = (key: SectionKey) => `print-${key}-heading`;

export interface PrintSectionProps {
  sectionKey: SectionKey;
  status?: SectionStatus;
  /** Starts the section on a new sheet. */
  newPage?: boolean;
  children: ReactNode;
}

/** A titled report section; its heading never ends a page on its own (see print.css). */
export function PrintSection({ sectionKey, status, newPage = false, children }: PrintSectionProps) {
  return (
    <section
      aria-labelledby={printHeadingId(sectionKey)}
      data-section={sectionKey}
      className={cn("print-section flex flex-col gap-3", newPage && "print-new-page")}
    >
      <header className="print-keep-with-next flex flex-col gap-0.5 border-b border-ink-900 pb-1.5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id={printHeadingId(sectionKey)} className="text-lg font-semibold text-ink-900">
            {SECTION_TITLES[sectionKey]}
          </h2>
          {status && <StatusTag sectionKey={sectionKey} status={status} />}
        </div>
        <p className="text-xs text-ink-600">{SECTION_DESCRIPTIONS[sectionKey]}</p>
      </header>
      {children}
    </section>
  );
}

/** A bordered block that is never split across pages. */
export function PrintCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("print-card rounded-lg border border-border p-3", className)}>
      {children}
    </div>
  );
}

export function PrintSubheading({ children }: { children: ReactNode }) {
  return <h3 className="print-keep-with-next text-sm font-semibold text-ink-900">{children}</h3>;
}

/** Where a record came from, with its reference and verification status: the printed evidence trail. */
export function SourceLine({ source, className }: { source: SourceRef; className?: string }) {
  return (
    <span className={cn("flex flex-col items-start gap-1", className)}>
      <span className="text-xs text-ink-900">{source.organization}</span>
      <span className="font-mono text-[0.6875rem] break-all text-ink-600">
        {source.source_reference}
      </span>
      <VerificationBadge status={source.verification_status} size="sm" />
    </span>
  );
}

/**
 * A print table that scrolls sideways on a narrow screen instead of crushing its columns; in print
 * the wrapper is ordinary flow (see print.css) so rows still split across sheets.
 */
export function PrintTable({ label, children }: { label: string; children: ReactNode }) {
  return (
    // Focusable so keyboard users can scroll it; only ever scrolls on a narrow screen.
    <div
      tabIndex={0}
      role="region"
      aria-label={label}
      className="print-scroll overflow-x-auto focus-visible:outline-2 focus-visible:outline-blue-600"
    >
      <table aria-label={label} className="w-full min-w-[34rem] border-collapse text-sm">
        {children}
      </table>
    </div>
  );
}

export const TH =
  "border-b border-ink-400 px-2 py-1.5 text-left align-bottom text-xs font-semibold text-ink-600 first:pl-0 last:pr-0";
export const TD = "border-b border-border px-2 py-2 align-top first:pl-0 last:pr-0";
