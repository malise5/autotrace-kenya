import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Inline field error: icon plus text, referenced from the field via aria-describedby. */
export function FieldErrorText({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm text-critical">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/** Shared control styling for marketing forms (inputs, native select, textarea). */
export const controlClass = cn(
  "h-11 w-full rounded-lg border border-input bg-surface px-3 text-base text-ink-900 transition-colors outline-none",
  "placeholder:text-ink-400 focus-visible:border-blue-600 focus-visible:ring-3 focus-visible:ring-blue-600/30",
  "aria-invalid:border-critical aria-invalid:ring-3 aria-invalid:ring-critical/15",
);

/** Builds aria props for a field from its ids and current error. */
export function describe(ids: { hint?: string; error: string }, error: string | undefined) {
  const describedBy = [ids.hint, error ? ids.error : undefined].filter(Boolean).join(" ");
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  } as const;
}
