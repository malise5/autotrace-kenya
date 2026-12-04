import {
  EyeOff,
  FileCheck2,
  ListChecks,
  QrCode,
  SearchCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";

const BENEFITS: readonly { title: string; body: string; Icon: LucideIcon }[] = [
  {
    title: "Every record shows its source",
    body: "Open any record to see which source supplied it, when, and whether it has been verified.",
    Icon: FileCheck2,
  },
  {
    title: "Gaps are shown, not hidden",
    body: "When a source has no records or does not respond, the report says so and names the source.",
    Icon: SearchCheck,
  },
  {
    title: "Made for the yard",
    body: "The verdict and a checklist of what to inspect in person come first, readable on a phone beside the car.",
    Icon: ListChecks,
  },
  {
    title: "Free preview before you pay",
    body: "See how many records each section holds before paying. No records found, no charge.",
    Icon: Wallet,
  },
  {
    title: "A report you can hand over",
    body: "Print it or save it as a PDF. Its QR code lets anyone confirm the copy is genuine and current.",
    Icon: QrCode,
  },
  {
    title: "Previous owners stay private",
    body: "Ownership changes appear as counts and dates. Names, contacts and ID numbers are never shown.",
    Icon: EyeOff,
  },
];

export function BenefitsList() {
  return (
    <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {BENEFITS.map(({ title, body, Icon }) => (
        <li key={title} className="flex gap-4 border-t border-border pt-5">
          <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-blue-600" />
          <div className="flex flex-col gap-1.5">
            <h3 className="text-base font-semibold text-navy-900">{title}</h3>
            <p className="text-base leading-relaxed text-ink-600">{body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
