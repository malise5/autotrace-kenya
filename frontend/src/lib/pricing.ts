import type { Price } from "@/lib/api/schemas";

export interface PricingPlan {
  id: "single" | "pack5" | "dealer";
  name: string;
  /** `null` means the price is agreed directly ("Contact us"). */
  price_kes: number | null;
  unit: string;
  features: string[];
}

const FREE_SEARCH = "Search and free preview of what records exist";
const NO_RECORDS_NO_CHARGE = "Never charged when no records are found";

/** Placeholder plans: amounts are not final and nothing is charged in the demo. */
export const PRICING_PLANS: readonly PricingPlan[] = [
  {
    id: "single",
    name: "Single report",
    price_kes: 1500,
    unit: "per report",
    features: [
      FREE_SEARCH,
      "Full report for one vehicle",
      "Mileage, accident, ownership, service and import records",
      "Printable report with a verification link",
      NO_RECORDS_NO_CHARGE,
    ],
  },
  {
    id: "pack5",
    name: "5-report pack",
    price_kes: 6000,
    unit: "for 5 reports",
    features: [
      FREE_SEARCH,
      "Five full reports to compare vehicles",
      "Everything in a single report",
      NO_RECORDS_NO_CHARGE,
    ],
  },
  {
    id: "dealer",
    name: "Dealer",
    price_kes: null,
    unit: "Volume pricing agreed per account",
    features: [
      FREE_SEARCH,
      "Volume reports for yards and importers",
      "Share verified reports with buyers",
      NO_RECORDS_NO_CHARGE,
    ],
  },
];

const singlePlan = PRICING_PLANS.find((plan) => plan.id === "single");
if (!singlePlan?.price_kes) throw new Error("PRICING_PLANS must include a priced single plan");

/** Placeholder price shown on a report preview: the single-report plan. Demo unlocks never take payment. */
export const PREVIEW_PRICE: Price = {
  amount: singlePlan.price_kes,
  currency: "KES",
  is_placeholder: true,
};
