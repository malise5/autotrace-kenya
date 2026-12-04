import { Car } from "lucide-react";
import type { SearchCandidate } from "@/lib/api/schemas";

export type CandidatePickerProps = {
  candidates: SearchCandidate[];
  onConfirm: (vehicleId: string) => void;
  pending: boolean;
};

export function CandidatePicker({ candidates, onConfirm, pending }: CandidatePickerProps) {
  return (
    <section aria-labelledby="candidate-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="candidate-heading" className="text-xl font-semibold text-navy-900">
          Which vehicle is this?
        </h2>
        <p className="text-sm text-ink-600">
          More than one vehicle matches this number. Choose the one that matches your logbook or the
          car in front of you.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {candidates.map((candidate) => {
          const title = [candidate.year, candidate.make, candidate.model].filter(Boolean).join(" ");
          return (
            <li key={candidate.vehicle_id}>
              <button
                type="button"
                disabled={pending}
                aria-busy={pending}
                onClick={() => onConfirm(candidate.vehicle_id)}
                className="flex min-h-16 w-full items-center gap-4 rounded-xl border border-border bg-surface p-4 text-left shadow-card outline-none hover:border-blue-600 focus-visible:ring-3 focus-visible:ring-blue-600/50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Car aria-hidden="true" className="size-6 shrink-0 text-ink-600" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-base font-semibold text-ink-900">{title}</span>
                  <span className="text-sm text-ink-600">
                    Engine number{" "}
                    <span className="font-mono">
                      {candidate.engine_number_masked ?? "not available"}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
