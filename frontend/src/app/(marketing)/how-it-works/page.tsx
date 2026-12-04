import { Check, Info, Minus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CHECK_VEHICLE_HREF } from "@/components/layout/nav";
import { HowItWorksSteps } from "@/components/marketing/HowItWorksSteps";
import { PageHeader, Section } from "@/components/marketing/Section";
import { Button } from "@/components/ui/button";
import { SEARCH_STEPS } from "@/lib/search-steps";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How AutoTrace turns a chassis number or VIN into a vehicle history report, which sources it checks, and what a report can and cannot tell you.",
};

const CAN_TELL = [
  "Records connected sources hold about the vehicle, each with its date and source",
  "Odometer readings over time, and where a later reading is lower than an earlier one",
  "Recorded accidents and damage, and inspection findings",
  "How many times ownership changed, and when",
  "Auction, export, shipping, inspection and registration events",
  "Which sources were checked, and which could not be reached",
];

const CANNOT_TELL = [
  "Events that were never recorded, or are held by sources not yet connected",
  "The vehicle's current mechanical condition",
  "Whether a past repair was done well",
  "Who the previous owners were — their personal details are never shown",
  "A guarantee: a clean report is not a substitute for a physical inspection",
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHeader
        title="How it works"
        intro="AutoTrace matches a chassis number or VIN to a vehicle, asks the sources it is connected to what they hold, and puts every record it finds into one report with its source attached."
      />

      <Section id="steps" title="From identifier to report">
        <HowItWorksSteps />
      </Section>

      <Section
        id="progress"
        tone="surface"
        title="What happens while you wait"
        intro="Most searches finish within a minute. Each stage, and each source being checked, is shown as it happens, including any source that does not respond."
      >
        <ol className="max-w-xl divide-y divide-border rounded-xl border border-border bg-surface shadow-card">
          {SEARCH_STEPS.map((step, index) => (
            <li key={step.key} className="flex items-center gap-4 px-5 py-4">
              <span
                aria-hidden="true"
                className="tabular flex size-7 shrink-0 items-center justify-center rounded-full bg-canvas font-mono text-xs font-medium text-navy-900"
              >
                {index + 1}
              </span>
              <span className="text-base text-ink-900">{step.label}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        id="limitations"
        title="What we can and cannot tell you"
        intro="A report describes records. It cannot describe what was never written down."
      >
        <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border shadow-card md:grid-cols-2">
          <div className="flex flex-col gap-4 bg-surface p-5 lg:p-8">
            <h3 className="text-lg font-semibold text-navy-900">What a report can tell you</h3>
            <ul className="flex flex-col gap-3">
              {CAN_TELL.map((item) => (
                <li key={item} className="flex gap-3 text-base leading-relaxed text-ink-900">
                  <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-navy-900" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4 bg-surface p-5 lg:p-8">
            <h3 className="text-lg font-semibold text-navy-900">What it cannot tell you</h3>
            <ul className="flex flex-col gap-3">
              {CANNOT_TELL.map((item) => (
                <li key={item} className="flex gap-3 text-base leading-relaxed text-ink-900">
                  <Minus aria-hidden="true" className="mt-1 size-4 shrink-0 text-ink-600" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-auto flex gap-3 rounded-lg bg-canvas px-4 py-3 text-sm leading-relaxed text-ink-900">
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-600" />
              Missing records do not prove that an event never occurred. Have the vehicle physically
              inspected before you pay a deposit.
            </p>
          </div>
        </div>
        <Button asChild className="h-12 w-full px-6 text-base sm:w-fit">
          <Link href={CHECK_VEHICLE_HREF}>Check a vehicle</Link>
        </Button>
      </Section>
    </>
  );
}
