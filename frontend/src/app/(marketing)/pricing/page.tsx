import { CreditCard, Smartphone } from "lucide-react";
import type { Metadata } from "next";
import { PricingPlans } from "@/components/marketing/PricingPlans";
import { PageHeader, Section } from "@/components/marketing/Section";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Free search and preview; pay in KES only when records are found. Single report, 5-report pack and dealer plans. Prices shown are placeholders.",
};

const PREVIEW_STEPS = [
  {
    title: "Search for free",
    body: "Enter a chassis number or VIN. Identifying the vehicle and checking sources costs nothing.",
  },
  {
    title: "See what exists",
    body: "The free preview shows the vehicle and how many records each section holds, so you know what you would be paying for.",
  },
  {
    title: "Pay only for records",
    body: "Unlock the full report only if records were found. When no records are found, there is nothing to buy.",
  },
];

export default function PricingPage() {
  return (
    <>
      <PageHeader
        title="Pricing"
        intro="One price per report, in Kenyan shillings. Searching and previews are always free."
      />

      <Section id="plans" title="Plans">
        <PricingPlans />
      </Section>

      <Section
        id="free-preview"
        tone="surface"
        title="Free preview, pay only when records are found"
      >
        <ol className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          {PREVIEW_STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-2 border-t border-border pt-5">
              <span className="tabular font-mono text-sm font-medium text-ink-600">
                Step {index + 1}
              </span>
              <h3 className="text-lg font-semibold text-navy-900">{step.title}</h3>
              <p className="text-base leading-relaxed text-ink-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="payment" title="Payment methods">
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:gap-6 lg:p-6">
          <div className="flex gap-2 text-navy-900">
            <Smartphone aria-hidden="true" className="size-6" />
            <CreditCard aria-hidden="true" className="size-6" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold text-navy-900">M-Pesa and card (coming soon)</p>
            <p className="text-base text-ink-600">
              Payments are not live yet. In this demo, unlocking a report is free and no payment is
              taken.
            </p>
          </div>
        </div>
      </Section>
    </>
  );
}
