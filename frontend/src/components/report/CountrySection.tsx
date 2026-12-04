import { NoDataState } from "@/components/status/NoDataState";
import type { FullReport } from "@/lib/api/schemas";
import { CountryHistoryTimeline } from "./CountryHistoryTimeline";
import { VehicleJourneyMap } from "./VehicleJourneyMap";

export interface CountrySectionProps {
  countries: FullReport["countries"];
  journey: FullReport["journey"];
  /** Sources that could not be checked, named in the empty state. */
  unavailableProviders?: string[];
}

export function CountrySection({ countries, journey, unavailableProviders }: CountrySectionProps) {
  if (countries.length === 0 && journey.length === 0) {
    return <NoDataState unavailableProviders={unavailableProviders} />;
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h3 className="text-base font-semibold text-navy-900">Evidenced journey</h3>
        <VehicleJourneyMap countries={countries} journey={journey} />
      </div>
      {countries.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-navy-900">Records by country</h3>
          <CountryHistoryTimeline countries={countries} />
        </div>
      )}
    </div>
  );
}
