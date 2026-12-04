"use client";

import { ArrowRight, Info } from "lucide-react";
import { useId, useState } from "react";
import { VehicleRiskBadge } from "@/components/status/VehicleRiskBadge";
import { Checkbox } from "@/components/ui/checkbox";
import type { FullReport } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { onSectionLinkClick, sectionHeadingId } from "./ReportSection";
import { DEPOSIT_CHECKLIST_TITLE, REASON_SEVERITY, riskCaveat } from "./report-copy";
import { SECTION_TITLES } from "./section-status";

type Risk = FullReport["risk"];
type Reason = Risk["reasons"][number];

function ReasonItem({ reason, compact = false }: { reason: Reason; compact?: boolean }) {
  const { label, Icon, tone } = REASON_SEVERITY[reason.severity];
  return (
    <li className={cn("flex gap-3", compact ? "py-2" : "py-3")}>
      <Icon
        aria-hidden="true"
        className={cn("mt-0.5 size-5 shrink-0", tone, compact && "size-4")}
      />
      <div className="flex min-w-0 flex-col gap-1">
        <p className={cn("text-ink-900", compact ? "text-sm" : "text-base")}>
          <span className={cn("font-semibold", tone)}>{label}</span>
          <span className="sr-only">:</span> {reason.text}
        </p>
        <a
          href={`#${reason.section}`}
          onClick={onSectionLinkClick(reason.section)}
          className="inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          View evidence<span className="sr-only"> in {SECTION_TITLES[reason.section]}</span>
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </a>
      </div>
    </li>
  );
}

function DepositChecklist({ checks }: { checks: Risk["physical_checks"] }) {
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set());
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const toggle = (code: string, on: boolean) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (on) next.add(code);
      else next.delete(code);
      return next;
    });

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={headingId} className="text-base font-semibold text-navy-900">
          {DEPOSIT_CHECKLIST_TITLE}
        </h3>
        <p aria-live="polite" className="tabular text-xs text-ink-600">
          {checked.size} of {checks.length} checked
        </p>
      </div>
      <ul className="flex flex-col gap-1">
        {checks.map(({ code, text }) => {
          const id = `${baseId}-${code}`;
          const isChecked = checked.has(code);
          return (
            <li key={code} className="flex items-start gap-3 py-1.5">
              <Checkbox
                id={id}
                checked={isChecked}
                onCheckedChange={(value) => toggle(code, value === true)}
                className="mt-0.5 size-5 bg-surface"
              />
              <label
                htmlFor={id}
                className={cn(
                  "cursor-pointer text-sm leading-5 text-ink-900",
                  isChecked && "text-ink-600 line-through decoration-ink-400",
                )}
              >
                {text}
              </label>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-ink-600">
        Ticks are kept on this device only while the page is open.
      </p>
    </section>
  );
}

export function RiskSummaryPanel({ risk }: { risk: Risk }) {
  const findings = risk.reasons.filter((r) => r.severity !== "info");
  const notes = risk.reasons.filter((r) => r.severity === "info");
  const caveat = riskCaveat(risk.level);

  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <div className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6">
        <header className="flex flex-col gap-3">
          <h2
            id={sectionHeadingId("risk")}
            tabIndex={-1}
            className="text-xs font-semibold tracking-wide text-ink-600 uppercase focus:outline-none"
          >
            Risk assessment
          </h2>
          <VehicleRiskBadge level={risk.level} size="lg" />
          <p className="text-lg leading-snug font-medium text-ink-900">{risk.headline}</p>
        </header>

        {findings.length > 0 && (
          <ul aria-label="Key findings" className="-my-3 divide-y divide-border">
            {findings.map((reason) => (
              <ReasonItem key={reason.code} reason={reason} />
            ))}
          </ul>
        )}

        {caveat && (
          <p className="flex gap-2 rounded-lg border border-border px-3 py-2.5 text-sm text-ink-900">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-600" />
            <span>{caveat}</span>
          </p>
        )}

        {notes.length > 0 && (
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-navy-900">Also noted</h3>
            <ul aria-label="Other notes" className="-mb-2 divide-y divide-border">
              {notes.map((reason) => (
                <ReasonItem key={reason.code} reason={reason} compact />
              ))}
            </ul>
          </div>
        )}

        <p className="text-xs text-ink-600">
          Assessed with methodology <span className="font-mono">{risk.methodology_version}</span>{" "}
          from records in connected sources only.
        </p>
      </div>

      {risk.physical_checks.length > 0 && <DepositChecklist checks={risk.physical_checks} />}
    </div>
  );
}
