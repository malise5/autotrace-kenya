import { Skeleton } from "@/components/ui/skeleton";

function CardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6">
      {children}
    </div>
  );
}

/** Placeholder with the same grid templates as the report, so content does not jump when it loads. */
export function VehicleReportSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-6xl px-4 py-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 lg:py-8"
    >
      <span role="status" className="sr-only">
        Loading report…
      </span>
      <div aria-hidden="true" className="hidden flex-col gap-2 lg:flex">
        <Skeleton className="mx-3 h-3 w-20" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-lg" />
        ))}
      </div>
      <div aria-hidden="true" className="flex min-w-0 flex-col gap-8">
        <CardShell>
          <div className="flex gap-4">
            <Skeleton className="h-20 w-20 shrink-0 rounded-lg min-[360px]:w-24 sm:w-36" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-3/4 max-w-sm" />
            </div>
          </div>
          <Skeleton className="h-10 w-2/3 max-w-xs" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-8 w-20 rounded-lg" />
            ))}
          </div>
        </CardShell>
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <CardShell>
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-10 w-36 rounded-lg" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-5/6" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </CardShell>
          <CardShell>
            <Skeleton className="h-5 w-48" />
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </CardShell>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
