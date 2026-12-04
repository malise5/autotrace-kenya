import {
  AlertCircle,
  FileSearch,
  FlaskConical,
  History,
  ShieldCheck,
  ShieldX,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { VerificationResult as Verification } from "@/lib/api/schemas";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS: Readonly<
  Record<
    Verification["status"],
    { label: string; text: string; Icon: LucideIcon; bg: string; fg: string }
  >
> = {
  valid: {
    label: "Valid",
    text: "This report was issued by AutoTrace.",
    Icon: ShieldCheck,
    bg: "bg-verified-bg",
    fg: "text-verified",
  },
  superseded: {
    label: "Superseded",
    text: "A newer report exists for this vehicle",
    Icon: History,
    bg: "bg-warning-bg",
    fg: "text-warning",
  },
  revoked: {
    label: "Revoked",
    text: "AutoTrace has withdrawn this report. Do not rely on it.",
    Icon: ShieldX,
    bg: "bg-critical-bg",
    fg: "text-critical",
  },
};

export const DEMO_VERIFICATION_NOTE =
  "This is a demo report. Demo reports are not issued for real vehicles.";
export const UNKNOWN_REPORT_TEXT = "No AutoTrace report has this ID. Check the code and try again.";

function Frame({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-xl px-4 py-10 sm:py-16">{children}</div>;
}

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-xl border border-border bg-surface p-5 shadow-card sm:p-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

function Eyebrow() {
  return (
    <p className="text-xs font-semibold tracking-wide text-ink-600 uppercase">
      Report verification
    </p>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
      <dt className="text-sm text-ink-600">{label}</dt>
      <dd className="min-w-0 text-base text-ink-900">{children}</dd>
    </div>
  );
}

const ABOUT =
  "Verification confirms that AutoTrace issued a report with this ID for the vehicle shown. It does not show the report's contents.";

/** Public confirmation that a printed or shared report is genuine, and whether it still stands. */
export function VerificationResult({ result }: { result: Verification }) {
  const status = STATUS[result.status];
  const vehicle = [result.make, result.model, result.year]
    .filter((p) => p !== null && String(p).trim() !== "")
    .join(" ");
  return (
    <Frame>
      <Card>
        <div className="flex flex-col gap-2">
          <Eyebrow />
          <h1 className="text-[22px] leading-tight font-semibold text-navy-900 sm:text-[28px]">
            Report <span className="font-mono break-all">{result.report_id}</span>
          </h1>
        </div>

        <div className={cn("flex items-start gap-3 rounded-lg px-4 py-3", status.bg)}>
          <status.Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", status.fg)} />
          <p className="flex flex-col gap-0.5">
            <span className={cn("text-base font-semibold", status.fg)}>{status.label}</span>
            <span className="text-sm text-ink-900">{status.text}</span>
          </p>
        </div>

        <dl className="flex flex-col gap-3">
          <Field label="Vehicle">{vehicle || "Not recorded"}</Field>
          <Field label="Identifier">
            <span className="font-mono break-all">{result.identifier_masked}</span>
          </Field>
          <Field label="Generated">
            <span className="tabular">{formatDateTime(result.generated_at)}</span>
          </Field>
        </dl>

        {result.is_demo && (
          <p className="flex items-start gap-2 rounded-lg bg-demo-bg px-3 py-2.5 text-sm text-demo">
            <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{DEMO_VERIFICATION_NOTE}</span>
          </p>
        )}

        <p className="text-sm text-ink-600">{ABOUT}</p>
      </Card>
    </Frame>
  );
}

export function VerificationNotFound({ reportId }: { reportId: string }) {
  return (
    <Frame>
      <Card>
        <FileSearch aria-hidden="true" className="size-8 text-ink-600" />
        <div className="flex flex-col gap-2">
          <Eyebrow />
          <h1 className="text-[22px] leading-tight font-semibold text-navy-900 sm:text-[28px]">
            Report not found
          </h1>
        </div>
        <p className="text-base text-ink-900">{UNKNOWN_REPORT_TEXT}</p>
        <p className="text-sm text-ink-600">
          You checked <span className="font-mono break-all text-ink-900">{reportId}</span>. Report
          IDs have the form{" "}
          <span className="font-mono whitespace-nowrap text-ink-900">ATK-XXXX-XXXX</span> and are
          printed at the top of every report.
        </p>
        <Button asChild variant="outline" className="h-10 w-fit px-4">
          <Link href="/">Back to home</Link>
        </Button>
      </Card>
    </Frame>
  );
}

export function VerificationError({ reportId }: { reportId: string }) {
  return (
    <Frame>
      <Card>
        <AlertCircle aria-hidden="true" className="size-8 text-critical" />
        <div className="flex flex-col gap-2">
          <Eyebrow />
          <h1 className="text-[22px] leading-tight font-semibold text-navy-900 sm:text-[28px]">
            We couldn&apos;t check this report
          </h1>
        </div>
        <p role="alert" className="text-base text-ink-600">
          The verification service did not respond. This says nothing about the report — try again
          in a moment.
        </p>
        <Button asChild className="h-10 w-fit px-4">
          {/* A full reload re-runs the server check; it works without JavaScript. */}
          <a href={`/verify/${encodeURIComponent(reportId)}`}>Try again</a>
        </Button>
      </Card>
    </Frame>
  );
}

export function VerificationSkeleton() {
  return (
    <Frame>
      <Card>
        <span className="sr-only" role="status">
          Checking report…
        </span>
        <div aria-hidden="true" className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-8 w-64 max-w-full" />
          </div>
          <Skeleton className="h-16 w-full" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-5 w-3/5" />
          </div>
        </div>
      </Card>
    </Frame>
  );
}
