"use client";

import { CarFront, Gauge, Globe2, Ship, Users, Wrench, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { DemoBanner } from "@/components/layout/DemoBanner";
import { ProviderStatusIndicator } from "@/components/status/ProviderStatusIndicator";
import { useUnlockReport } from "@/lib/api/queries";
import type { FullReport, PreviewReport, SectionKey, VehicleReport } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { AccidentHistoryTimeline } from "./AccidentHistoryTimeline";
import { CountrySection } from "./CountrySection";
import { DataSourcesSection } from "./DataSourcesSection";
import { EvidenceProvider } from "./EvidenceDrawer";
import { ImportHistoryTimeline } from "./ImportHistoryTimeline";
import { LimitationsSection } from "./LimitationsSection";
import { LockedSectionCard, type CountUnit } from "./LockedSectionCard";
import { MileageSection } from "./MileageSection";
import { OwnershipTimeline } from "./OwnershipTimeline";
import { ReportSection, SECTION_SCROLL_MARGIN, sectionHeadingId } from "./ReportSection";
import { ReportSectionNav, type ReportNavItem } from "./ReportSectionNav";
import { unavailableProviderNames } from "./report-utils";
import { RiskSummaryPanel } from "./RiskSummaryPanel";
import { ServiceHistoryTable } from "./ServiceHistoryTable";
import { SECTION_DESCRIPTIONS, SECTION_TITLES, sectionStatus } from "./section-status";
import { UnlockPanel } from "./UnlockPanel";
import { VehicleOverviewCard } from "./VehicleOverviewCard";
import { VehicleSummaryCards } from "./VehicleSummaryCards";

export interface ReportSectionEntry {
  key: SectionKey;
  description: string;
  /**
   * Body of a section rendered below the summary, wrapped in `ReportSection`.
   * Omitted for overview and risk, which form the verdict block at the top of the report.
   */
  render?: (report: FullReport) => ReactNode;
}

/**
 * Sections of a full report in spec order. Only sections listed here appear in the navigation and
 * on the page, so a section is never advertised before it can be shown.
 */
export const REPORT_SECTIONS: readonly ReportSectionEntry[] = [
  { key: "overview", description: SECTION_DESCRIPTIONS.overview },
  { key: "risk", description: SECTION_DESCRIPTIONS.risk },
  {
    key: "countries",
    description: SECTION_DESCRIPTIONS.countries,
    render: (report) => (
      <CountrySection
        countries={report.countries}
        journey={report.journey}
        unavailableProviders={unavailableProviderNames(report)}
      />
    ),
  },
  {
    key: "mileage",
    description: SECTION_DESCRIPTIONS.mileage,
    render: (report) => (
      <MileageSection
        mileage={report.mileage}
        unavailableProviders={unavailableProviderNames(report)}
      />
    ),
  },
  {
    key: "accidents",
    description: SECTION_DESCRIPTIONS.accidents,
    render: (report) => (
      <AccidentHistoryTimeline
        accidents={report.accidents}
        unavailableProviders={unavailableProviderNames(report)}
      />
    ),
  },
  {
    key: "ownership",
    description: SECTION_DESCRIPTIONS.ownership,
    render: (report) => (
      <OwnershipTimeline
        ownership={report.ownership}
        unavailableProviders={unavailableProviderNames(report)}
      />
    ),
  },
  {
    key: "service",
    description: SECTION_DESCRIPTIONS.service,
    render: (report) => (
      <ServiceHistoryTable
        service={report.service}
        unavailableProviders={unavailableProviderNames(report)}
      />
    ),
  },
  {
    key: "import_export",
    description: SECTION_DESCRIPTIONS.import_export,
    render: (report) => (
      <ImportHistoryTimeline
        events={report.import_export}
        unavailableProviders={unavailableProviderNames(report)}
      />
    ),
  },
  {
    key: "sources",
    description: SECTION_DESCRIPTIONS.sources,
    render: (report) => (
      <div className="flex flex-col gap-6">
        <DataSourcesSection sources={report.sources} />
        <LimitationsSection limitations={report.limitations} />
      </div>
    ),
  },
];

/** Highlights the section currently under the sticky header as the reader scrolls. */
function useActiveSection(keys: readonly SectionKey[]): SectionKey | null {
  const [active, setActive] = useState<SectionKey | null>(keys[0] ?? null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = keys.find((key) => visible.has(key));
        if (first) setActive(first);
      },
      { rootMargin: "-144px 0px -50% 0px" },
    );
    for (const key of keys) {
      const element = document.getElementById(key);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [keys]);

  return active;
}

export interface ReportViewProps {
  report: VehicleReport;
  /**
   * Actions on a full report (the PDF download): under the section rail on desktop and, below
   * `lg` where the rail is hidden, straight after the verdict and its checklist (spec §13 phone wireframe).
   */
  actions?: ReactNode;
}

/** The single place that decides between the preview and the full report layout. */
export function ReportView({ report, actions }: ReportViewProps) {
  useFocusRiskAfterUnlock(report.access);
  return (
    <EvidenceProvider>
      {report.is_demo && <DemoBanner />}
      {report.access === "full" ? (
        <FullReportLayout report={report} actions={actions} />
      ) : (
        <PreviewReportLayout report={report} />
      )}
    </EvidenceProvider>
  );
}

function OverviewSection({ report, className }: { report: VehicleReport; className?: string }) {
  return (
    <section
      id="overview"
      aria-labelledby={sectionHeadingId("overview")}
      className={cn(SECTION_SCROLL_MARGIN, className)}
    >
      <VehicleOverviewCard
        vehicle={report.vehicle}
        reportId={report.report_id}
        generatedAt={report.generated_at}
        isDemo={report.is_demo}
      />
    </section>
  );
}

/** Gated sections in report order. Import & export has no summary count, so it has no `count`. */
const LOCKED_SECTIONS: readonly {
  key: SectionKey;
  icon: LucideIcon;
  count?: (summary: PreviewReport["summary"]) => number | null;
  unit?: CountUnit;
}[] = [
  {
    key: "countries",
    icon: Globe2,
    count: (s) => s.countries_with_records,
    unit: { one: "country with records", many: "countries with records" },
  },
  { key: "mileage", icon: Gauge, count: (s) => s.mileage_observations },
  { key: "accidents", icon: CarFront, count: (s) => s.accidents },
  {
    key: "ownership",
    icon: Users,
    count: (s) => s.ownership_changes,
    unit: { one: "ownership change recorded", many: "ownership changes recorded" },
  },
  { key: "service", icon: Wrench, count: (s) => s.service_records },
  { key: "import_export", icon: Ship },
];

/** After a successful unlock the preview is replaced in place, so move focus to the new verdict. */
function useFocusRiskAfterUnlock(access: VehicleReport["access"]) {
  const wasPreview = useRef(access === "preview");
  useEffect(() => {
    if (access === "full" && wasPreview.current) {
      // Never lose focus: the page's main landmark is the fallback target.
      (
        document.getElementById(sectionHeadingId("risk")) ?? document.getElementById("main")
      )?.focus();
    }
    wasPreview.current = access === "preview";
  }, [access]);
}

function PreviewReportLayout({ report }: { report: PreviewReport }) {
  const unlock = useUnlockReport(report.report_id);

  async function handleUnlock() {
    if (unlock.isPending) return;
    try {
      // mutateAsync, not mutate callbacks: the cache update unmounts this layout before callbacks would run.
      await unlock.mutateAsync();
      toast.success("Demo unlock — no payment was taken.");
    } catch {
      // Surfaced inline by UnlockPanel through `unlock.isError`.
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 lg:py-8">
      <OverviewSection report={report} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {report.price && (
          // First in the DOM so a phone shows it straight after the overview; the grid places it on the right.
          <UnlockPanel
            price={report.price}
            onUnlock={() => void handleUnlock()}
            pending={unlock.isPending}
            failed={unlock.isError}
            className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1"
          />
        )}
        <div className="flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-start-1">
          <VehicleSummaryCards summary={report.summary} />
          <section aria-labelledby="locked-heading" className="flex flex-col gap-3">
            <h2 id="locked-heading" className="text-base font-semibold text-navy-900">
              In the full report
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {LOCKED_SECTIONS.map(({ key, icon, count, unit }) => (
                <LockedSectionCard
                  key={key}
                  title={SECTION_TITLES[key]}
                  count={count?.(report.summary)}
                  unit={unit}
                  icon={icon}
                />
              ))}
            </ul>
          </section>
          <section aria-labelledby="sources-heading" className="flex flex-col gap-3">
            <h2 id="sources-heading" className="text-base font-semibold text-navy-900">
              Sources checked
            </h2>
            <ul className="grid gap-4 rounded-xl border border-border bg-surface p-4 shadow-card sm:grid-cols-2">
              {report.sources.map((source) => (
                <li key={source.provider_id}>
                  <ProviderStatusIndicator provider={source} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function FullReportLayout({ report, actions }: { report: FullReport; actions?: ReactNode }) {
  const items: ReportNavItem[] = useMemo(
    () =>
      REPORT_SECTIONS.map(({ key }) => ({
        key,
        title: SECTION_TITLES[key],
        status: sectionStatus(report, key),
      })),
    [report],
  );
  const keys = useMemo(() => items.map((item) => item.key), [items]);
  const activeKey = useActiveSection(keys);
  const bodySections = REPORT_SECTIONS.filter((entry) => entry.render);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 lg:py-8">
      <aside className="hidden lg:block">
        <ReportSectionNav
          variant="rail"
          items={items}
          activeKey={activeKey}
          footer={actions && <div className="mt-4">{actions}</div>}
          className="sticky top-24"
        />
      </aside>

      <div className="flex min-w-0 flex-col gap-8">
        {/* Every block is a direct child of this column so the sticky pill nav keeps sticking down the page. */}
        <OverviewSection report={report} />
        <section
          id="risk"
          aria-labelledby={sectionHeadingId("risk")}
          className={SECTION_SCROLL_MARGIN}
        >
          <RiskSummaryPanel risk={report.risk} />
        </section>
        {actions && <div className="-mt-4 lg:hidden">{actions}</div>}
        <ReportSectionNav
          variant="pills"
          items={items}
          activeKey={activeKey}
          className="lg:hidden"
        />
        <VehicleSummaryCards summary={report.summary} />

        {bodySections.map((entry) => (
          <ReportSection
            key={entry.key}
            id={entry.key}
            title={SECTION_TITLES[entry.key]}
            description={entry.description}
            status={sectionStatus(report, entry.key)}
          >
            {entry.render?.(report)}
          </ReportSection>
        ))}
      </div>
    </div>
  );
}
