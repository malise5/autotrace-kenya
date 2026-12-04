import type { SearchStep } from "@/lib/api/schemas";

/** Search progress steps in order; their labels are shown verbatim on the progress screen and /how-it-works. */
export const SEARCH_STEPS: readonly Pick<SearchStep, "key" | "label">[] = [
  { key: "validating", label: "Validating vehicle identifier" },
  { key: "identifying", label: "Identifying vehicle" },
  { key: "country_records", label: "Checking available country records" },
  { key: "mileage", label: "Retrieving historical mileage" },
  { key: "accidents", label: "Checking accident records" },
  { key: "report", label: "Preparing vehicle report" },
];
