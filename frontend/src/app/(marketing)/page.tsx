import type { Metadata } from "next";
import Link from "next/link";
import { BenefitsList } from "@/components/marketing/BenefitsList";
import { FaqList } from "@/components/marketing/FaqList";
import { Hero } from "@/components/marketing/Hero";
import { HowItWorksSteps } from "@/components/marketing/HowItWorksSteps";
import { PricingPlans } from "@/components/marketing/PricingPlans";
import { ReportRevealsGrid } from "@/components/marketing/ReportRevealsGrid";
import { SampleReportPreview } from "@/components/marketing/SampleReportPreview";
import { Section } from "@/components/marketing/Section";
import { vehicleTitle } from "@/components/report/report-utils";
import { apiFetch } from "@/lib/api/client";
import { VehicleReportSchema, type FullReport } from "@/lib/api/schemas";
import { FAQ_ITEMS } from "@/lib/faq";
import { SAMPLE_REPORT_ID } from "@/lib/sample-report";

export const metadata: Metadata = {
  title: "Vehicle history checks for Kenya",
  description:
    "Check a used car's mileage records, accident history, ownership events and import information by chassis number or VIN before you pay a deposit.",
};

// The sample report is fetched per request, so a build never depends on the API being up.
export const dynamic = "force-dynamic";

/** The homepage waits at most this long for the sample report before rendering without it. */
const SAMPLE_FETCH_TIMEOUT_MS = 2000;

/**
 * The sample report, or `null` when it cannot be loaded in time: the homepage never fails or
 * stalls because of it.
 */
async function loadSampleReport(): Promise<FullReport | null> {
  try {
    const report = await apiFetch(`/reports/${SAMPLE_REPORT_ID}`, VehicleReportSchema, {
      cache: "no-store",
      signal: AbortSignal.timeout(SAMPLE_FETCH_TIMEOUT_MS),
    });
    return report.access === "full" ? report : null;
  } catch {
    return null;
  }
}

const textLink =
  "rounded-sm text-base font-medium text-blue-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export default async function HomePage() {
  const sample = await loadSampleReport();

  return (
    <>
      <Hero />

      <Section
        id="how-it-works"
        title="How it works"
        intro="Four steps from the number on the logbook to a report you can act on."
        aside={
          <Link href="/how-it-works" className={textLink}>
            More about how it works
          </Link>
        }
      >
        <HowItWorksSteps />
      </Section>

      <Section
        id="report-contents"
        tone="surface"
        title="What the report reveals"
        intro="Eight sections, each built from dated records with their sources. When a source has nothing, the section says so."
      >
        <ReportRevealsGrid />
      </Section>

      {sample && (
        <Section
          id="sample-report"
          title="See a sample report"
          intro={`An excerpt from the report on a fictional ${vehicleTitle(sample.vehicle)}. Real reports use the same layout.`}
        >
          <SampleReportPreview report={sample} />
        </Section>
      )}

      <Section
        id="benefits"
        tone="surface"
        title="Honest about what the records show"
        intro="A history report is only useful if you can see where each fact came from, and what is missing."
      >
        <BenefitsList />
      </Section>

      <Section
        id="pricing"
        title="Pricing"
        intro="Searching and previews are free. You pay only when records are found."
        aside={
          <Link href="/pricing" className={textLink}>
            Pricing details
          </Link>
        }
      >
        <PricingPlans />
      </Section>

      <Section id="faq" tone="surface" title="Questions buyers ask">
        <FaqList items={FAQ_ITEMS.slice(0, 5)} />
        {/* After the list at every width, so on phones it follows the questions it extends. */}
        <Link href="/faq" className={`${textLink} w-fit`}>
          See all questions
        </Link>
      </Section>
    </>
  );
}
