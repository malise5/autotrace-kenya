import { Check, Info } from "lucide-react";
import Link from "next/link";
import { CHECK_VEHICLE_HREF } from "@/components/layout/nav";
import { Button } from "@/components/ui/button";
import { formatKes } from "@/lib/format";
import { PRICING_PLANS, type PricingPlan } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export const PLACEHOLDER_PRICING_LABEL = "Placeholder pricing";

function PlanAction({ plan }: { plan: PricingPlan }) {
  const dealer = plan.price_kes === null;
  return (
    <Button
      asChild
      variant={dealer ? "outline" : "default"}
      className={cn("mt-auto h-12 w-full text-base", dealer && "border-navy-900 text-navy-900")}
    >
      {dealer ? (
        <Link href="/contact?topic=dealer">Contact us</Link>
      ) : (
        <Link href={CHECK_VEHICLE_HREF}>Check a vehicle</Link>
      )}
    </Button>
  );
}

/** The three plans from the pricing config. Prices are placeholders and labelled as such. */
export function PricingPlans() {
  return (
    <div className="flex flex-col gap-5">
      <p className="flex w-fit flex-col gap-0.5 rounded-lg bg-neutral-bg px-3 py-2 text-sm text-neutral sm:flex-row sm:items-center sm:gap-2 sm:py-1.5">
        <span className="flex items-center gap-2 font-medium">
          <Info aria-hidden="true" className="size-4 shrink-0" />
          {PLACEHOLDER_PRICING_LABEL}
        </span>
        <span className="pl-6 sm:pl-0">
          <span className="hidden sm:inline">— </span>Amounts are not final; nothing is charged in
          the demo.
        </span>
      </p>
      <ul className="grid gap-4 md:grid-cols-3">
        {PRICING_PLANS.map((plan) => (
          <li
            key={plan.id}
            aria-label={`${plan.name} plan`}
            className="flex flex-col gap-6 rounded-xl border border-border bg-surface p-5 shadow-card lg:p-6"
          >
            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-semibold text-navy-900">{plan.name}</h3>
              <p className="flex flex-col gap-1">
                <span className="tabular text-[36px] leading-none font-semibold tracking-tight text-navy-900">
                  {plan.price_kes === null ? "On request" : formatKes(plan.price_kes)}
                </span>
                <span className="text-sm text-ink-600">{plan.unit}</span>
              </p>
            </div>
            <ul className="flex flex-col gap-2.5 border-t border-border pt-5">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2.5 text-sm leading-relaxed text-ink-900">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-navy-900" />
                  {feature}
                </li>
              ))}
            </ul>
            <PlanAction plan={plan} />
          </li>
        ))}
      </ul>
    </div>
  );
}
