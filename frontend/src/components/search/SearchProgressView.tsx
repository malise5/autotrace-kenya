"use client";

import { AlertCircle, SearchX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { DemoBanner } from "@/components/layout/DemoBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { useConfirmSearch, useCreateSearch, useSearch } from "@/lib/api/queries";
import type { Search } from "@/lib/api/schemas";
import { CandidatePicker } from "./CandidatePicker";
import { ProviderList, SearchProgress } from "./SearchProgress";
import { VehicleSearchForm } from "./VehicleSearchForm";

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

function NotFound() {
  return (
    <Panel>
      <SearchX aria-hidden="true" className="size-8 text-ink-600" />
      <h1 className="text-2xl font-semibold text-navy-900">We couldn&apos;t find this search</h1>
      <p className="text-ink-600">
        The link may be incomplete or the search may have expired. Start a new search below.
      </p>
      <VehicleSearchForm variant="compact" />
      <Link href="/" className="w-fit text-sm font-medium text-blue-600 hover:underline">
        Back to home
      </Link>
    </Panel>
  );
}

function Loading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only" role="status">
        Loading search…
      </span>
      <Skeleton className="h-8 w-3/4" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

function NoMatch({ search }: { search: Search }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-navy-900">
        We couldn&apos;t identify this vehicle in connected sources
      </h1>
      <p className="text-ink-600">
        The identifier may still be valid. Connected sources may simply not hold records for this
        vehicle. Check the number on the logbook or chassis plate and try again.
      </p>
      <ProviderList providers={search.providers} />
      <VehicleSearchForm variant="compact" defaultIdentifier={search.identifier} />
    </div>
  );
}

function Failed({ search }: { search: Search }) {
  const router = useRouter();
  const create = useCreateSearch();
  const retry = () =>
    create.mutate(
      { identifier: search.identifier },
      { onSuccess: ({ search_id }) => router.push(`/search/${search_id}`) },
    );
  return (
    <Panel>
      <AlertCircle aria-hidden="true" className="size-8 text-critical" />
      <h1 className="text-2xl font-semibold text-navy-900">
        We couldn&apos;t complete this search
      </h1>
      <p className="text-ink-600">
        Something went wrong while checking <span className="font-mono">{search.identifier}</span>.
        No report was produced.
      </p>
      {create.isError ? (
        <p role="alert" className="text-sm text-critical">
          We couldn&apos;t start a new search. Please try again.
        </p>
      ) : null}
      <Button
        type="button"
        onClick={retry}
        disabled={create.isPending}
        className="w-fit bg-navy-900 text-white hover:bg-navy-700"
      >
        Retry
      </Button>
      {/* The search record keeps only the identifier, so say so rather than drop details silently. */}
      <p className="text-sm text-ink-600">
        Retry checks the same chassis number or VIN. If you added an engine or registration number,
        it is not kept — start a new search to include it.
      </p>
    </Panel>
  );
}

export function SearchProgressView({ searchId }: { searchId: string }) {
  const router = useRouter();
  const query = useSearch(searchId);
  const confirm = useConfirmSearch(searchId);
  const search = query.data;
  const notFound =
    query.error instanceof ApiError && query.error.status >= 400 && query.error.status < 500;

  const reportId = search?.status === "completed" ? search.report_id : null;
  useEffect(() => {
    if (reportId) router.replace(`/reports/${reportId}`);
  }, [reportId, router]);

  let body: React.ReactNode;
  if (notFound) {
    body = <NotFound />;
  } else if (!search) {
    body = query.isError ? (
      <Panel>
        <h1 className="text-2xl font-semibold text-navy-900">We couldn&apos;t load this search</h1>
        <p role="status" className="text-ink-600">
          Connection lost — retrying…
        </p>
      </Panel>
    ) : (
      <Loading />
    );
  } else if (search.status === "no_match") {
    body = <NoMatch search={search} />;
  } else if (search.status === "failed" || (search.status === "completed" && !search.report_id)) {
    body = <Failed search={search} />;
  } else if (search.status === "needs_confirmation") {
    body = (
      <div className="flex flex-col gap-6">
        <CandidatePicker
          candidates={search.candidates}
          pending={confirm.isPending}
          onConfirm={(vehicle_id) =>
            confirm.mutate(
              { vehicle_id },
              { onSuccess: (next) => router.replace(`/search/${next.search_id}`) },
            )
          }
        />
        {confirm.isError ? (
          <p role="alert" className="text-sm text-critical">
            We couldn&apos;t confirm that vehicle. Please try again.
          </p>
        ) : null}
      </div>
    );
  } else {
    body = <SearchProgress search={search} isPollError={query.isPollError} />;
  }

  return (
    <>
      {search?.is_demo && !notFound ? <DemoBanner /> : null}
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">{body}</div>
    </>
  );
}
