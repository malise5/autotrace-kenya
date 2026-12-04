"use client";

import { Info } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { NoDataState } from "@/components/status/NoDataState";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { FullReport } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { MileageAnomalyCard } from "./MileageAnomalyCard";
import { MILEAGE_CHART_HEIGHT } from "./mileage-chart-utils";
import { MileageReadingsTable } from "./MileageReadingsTable";
import {
  ANOMALY_READING_LABEL,
  CONFIDENCE_HELP,
  MILEAGE_CHART_CAPTION,
  mileageConfidenceText,
} from "./report-copy";

// Recharts loads only in the browser and after the verdict, so the report's first paint never waits for it.
const MileageHistoryChart = dynamic(
  () => import("./MileageHistoryChart").then((m) => m.MileageHistoryChart),
  {
    ssr: false,
    loading: () => (
      <Skeleton
        aria-hidden="true"
        className={cn("w-full rounded-lg bg-neutral-bg", MILEAGE_CHART_HEIGHT)}
      />
    ),
  },
);

type Mileage = FullReport["mileage"];

function ConfidenceLine({ mileage }: { mileage: Mileage }) {
  // Controlled so a tap opens it on touch screens, where there is no hover.
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-start gap-1.5">
      <p className="text-sm text-ink-900">{mileageConfidenceText(mileage)}</p>
      <TooltipProvider>
        <Tooltip open={open} onOpenChange={setOpen}>
          <TooltipTrigger
            type="button"
            aria-label="About mileage confidence"
            onClick={() => setOpen((value) => !value)}
            className="-my-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-ink-600 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Info aria-hidden="true" className="size-4" />
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4} className="max-w-72 text-pretty">
            {CONFIDENCE_HELP}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

export interface MileageSectionProps {
  mileage: Mileage;
  /** Sources that could not be checked, named in the empty state. */
  unavailableProviders?: string[];
}

/** Anomalies first, then how far the readings can be trusted, then the chart and every reading. */
export function MileageSection({ mileage, unavailableProviders }: MileageSectionProps) {
  if (mileage.readings.length === 0) {
    return <NoDataState unavailableProviders={unavailableProviders} />;
  }
  const anomalyIds = new Set(mileage.anomalies.flatMap((a) => a.reading_ids));
  return (
    <div className="flex flex-col gap-4">
      {mileage.anomalies.map((anomaly) => (
        <MileageAnomalyCard key={anomaly.id} anomaly={anomaly} readings={mileage.readings} />
      ))}
      <ConfidenceLine mileage={mileage} />
      <figure className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 shadow-card lg:p-6">
        <MileageHistoryChart readings={mileage.readings} anomalies={mileage.anomalies} />
        <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-600">
          <span>{MILEAGE_CHART_CAPTION}</span>
          {mileage.anomalies.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-warning" />⚠{" "}
              {ANOMALY_READING_LABEL}
            </span>
          )}
        </figcaption>
      </figure>
      <MileageReadingsTable readings={mileage.readings} anomalyReadingIds={anomalyIds} />
    </div>
  );
}
