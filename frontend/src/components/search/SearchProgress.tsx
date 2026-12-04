import { Check, Circle, Loader2, Minus, X, type LucideIcon } from "lucide-react";
import { ProviderStatusIndicator } from "@/components/status/ProviderStatusIndicator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Search, SearchProvider, SearchStep } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";

const STEP_CONFIG: Record<
  SearchStep["state"],
  { Icon: LucideIcon; tone: string; text: string; status: string; spin?: boolean }
> = {
  done: { Icon: Check, tone: "text-verified", text: "text-ink-900", status: "Done" },
  active: {
    Icon: Loader2,
    tone: "text-blue-600",
    text: "font-medium text-ink-900",
    status: "In progress",
    spin: true,
  },
  pending: { Icon: Circle, tone: "text-ink-400", text: "text-ink-600", status: "Waiting" },
  skipped: { Icon: Minus, tone: "text-ink-400", text: "text-ink-600", status: "Skipped" },
  failed: { Icon: X, tone: "text-critical", text: "text-critical", status: "Failed" },
};

export function SearchSteps({ steps }: { steps: SearchStep[] }) {
  return (
    <ol aria-live="polite" className="flex flex-col gap-3">
      {steps.map((step) => {
        const { Icon, tone, text, status, spin } = STEP_CONFIG[step.state];
        return (
          <li
            key={step.key}
            aria-current={step.state === "active" ? "step" : undefined}
            className="flex items-center gap-3"
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "size-5 shrink-0",
                tone,
                spin && "animate-spin motion-reduce:animate-none",
              )}
            />
            <span className={cn("text-base", text)}>{step.label}</span>
            <span className="sr-only">{status}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function ProviderList({ providers }: { providers: SearchProvider[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold text-ink-900">Data sources</CardTitle>
      </CardHeader>
      <CardContent>
        {providers.length === 0 ? (
          <p className="text-sm text-ink-600">
            Sources will appear here once the vehicle is identified.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {providers.map((provider) => (
              <li key={provider.provider_id}>
                <ProviderStatusIndicator provider={provider} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function SearchProgress({ search, isPollError }: { search: Search; isPollError: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-navy-900">
        Checking <span className="font-mono break-all">{search.identifier}</span>
      </h1>
      {isPollError ? (
        <p
          role="status"
          className="rounded-lg border border-warning/30 bg-warning-bg px-4 py-3 text-sm text-warning"
        >
          Connection lost — retrying…
        </p>
      ) : null}
      <SearchSteps steps={search.steps} />
      <ProviderList providers={search.providers} />
    </div>
  );
}
