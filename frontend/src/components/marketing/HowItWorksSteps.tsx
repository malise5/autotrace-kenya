interface Step {
  title: string;
  body: string;
}

export const HOW_IT_WORKS_STEPS: readonly Step[] = [
  {
    title: "Enter the chassis number or VIN",
    body: "Copy it from the logbook, the auction sheet or the plate on the car. Engine and registration numbers are optional.",
  },
  {
    title: "We identify the vehicle",
    body: "The identifier is matched to a make, model and year. If more than one vehicle matches, you choose the right one.",
  },
  {
    title: "We check connected sources",
    body: "Auction, export, inspection, service and registration records from connected sources in the countries the vehicle has been in. A source that does not respond is named.",
  },
  {
    title: "Read the preview, then the report",
    body: "The free preview shows how many records exist. The full report links every finding to the record and source behind it.",
  },
];

/** The four-step process as an ordered list: a row on wide screens, a column on phones. */
export function HowItWorksSteps() {
  return (
    <ol className="grid gap-0 md:grid-cols-2 md:gap-x-8 md:gap-y-10 lg:grid-cols-4 lg:gap-x-6">
      {HOW_IT_WORKS_STEPS.map(({ title, body }, index) => (
        <li key={title} className="relative flex gap-4 pb-8 last:pb-0 md:flex-col md:pb-0">
          {/* Connector: vertical on phones, horizontal on large screens. */}
          {index < HOW_IT_WORKS_STEPS.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute top-11 bottom-1 left-5 w-px bg-border md:hidden lg:top-5 lg:right-0 lg:bottom-auto lg:left-14 lg:block lg:h-px lg:w-auto"
            />
          )}
          <span className="tabular relative flex size-10 shrink-0 items-center justify-center rounded-full border border-navy-900 bg-surface font-mono text-sm font-medium text-navy-900">
            {index + 1}
          </span>
          <div className="flex flex-col gap-2 pt-1.5 md:pt-0">
            <h3 className="text-lg leading-snug font-semibold text-navy-900">{title}</h3>
            <p className="text-base leading-relaxed text-ink-600">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
