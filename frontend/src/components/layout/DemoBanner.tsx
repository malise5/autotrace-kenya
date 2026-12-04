import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export const DEMO_BANNER_TEXT =
  "DEMO DATA — this report uses fictional vehicles, providers and records for demonstration.";

export function DemoBanner({ className }: { className?: string }) {
  return (
    <div role="note" className={cn("w-full bg-demo-bg text-demo", className)}>
      <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2 text-sm font-medium sm:items-center">
        <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0 sm:mt-0" />
        <span>{DEMO_BANNER_TEXT}</span>
      </p>
    </div>
  );
}
