import { AlertCircle, Loader2, LockOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Price } from "@/lib/api/schemas";
import { formatKes } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface UnlockPanelProps {
  price: Price;
  onUnlock: () => void;
  pending: boolean;
  failed?: boolean;
  className?: string;
}

export function UnlockPanel({
  price,
  onUnlock,
  pending,
  failed = false,
  className,
}: UnlockPanelProps) {
  return (
    <section
      aria-labelledby="unlock-heading"
      className={cn(
        "flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6",
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 id="unlock-heading" className="text-base font-semibold text-navy-900">
          Full report
        </h2>
        <p className="tabular text-[28px] leading-8 font-semibold text-navy-900">
          {formatKes(price.amount)}
        </p>
        {price.is_placeholder && (
          <p className="text-xs font-medium text-ink-600">Placeholder pricing</p>
        )}
      </div>
      <p className="text-sm text-ink-900">
        Free preview. You are only charged when records are found.
      </p>
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          onClick={onUnlock}
          disabled={pending}
          aria-busy={pending}
          className="h-11 w-full gap-2 px-4"
        >
          {pending ? (
            <Loader2
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
          ) : (
            <LockOpen aria-hidden="true" className="size-4" />
          )}
          Unlock full report
        </Button>
        {failed && (
          <p role="alert" className="flex items-start gap-2 text-sm text-critical">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            We couldn&apos;t unlock this report. Please try again.
          </p>
        )}
        <p className="text-xs text-ink-600">
          Demo — no payment is taken. In the live service, payment will be by M-Pesa or card.
        </p>
      </div>
    </section>
  );
}
