import { EyeOff, FileSearch, MessageSquareWarning, SearchX, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section } from "@/components/marketing/Section";

export const metadata: Metadata = {
  title: "About",
  description:
    "Why AutoTrace exists, the principles every report follows, and how we protect personal data under Kenya's Data Protection Act, 2019.",
};

const PRINCIPLES: readonly { title: string; body: string; Icon: LucideIcon }[] = [
  {
    title: "Sources are shown",
    body: "Every record in a report names the source that supplied it and whether it has been verified. You can check our working.",
    Icon: FileSearch,
  },
  {
    title: "Unavailable is shown as unavailable",
    body: "If a source has no records, or could not be reached, the report says so and names it. An empty section never pretends to be a clean one.",
    Icon: SearchX,
  },
  {
    title: "Records, not accusations",
    body: "We describe what the records show and how it may be explained. We do not label sellers, dealers or importers, and we never claim to know why a record changed.",
    Icon: MessageSquareWarning,
  },
  {
    title: "Privacy comes first",
    body: "Reports are about vehicles, not people. Previous owners' personal details are never shown.",
    Icon: EyeOff,
  },
];

const DATA_COMMITMENTS = [
  "We handle personal data under Kenya's Data Protection Act, 2019.",
  "Reports show ownership changes as counts and dates only. Names, phone numbers, addresses and ID numbers of previous owners are never shown.",
  "Under that Act you have rights over personal data about you, including access and correction.",
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="About AutoTrace"
        intro="Most used cars in Kenya arrive with a history recorded somewhere else: at an auction in Japan, a workshop in the UK, an inspection at Mombasa. AutoTrace brings those records together so a buyer can read them before paying, not after."
      >
        <section
          aria-labelledby="mission-heading"
          className="mt-6 flex max-w-3xl flex-col gap-2 border-l-2 border-navy-900 pl-5"
        >
          <h2 id="mission-heading" className="text-sm font-semibold text-ink-600">
            Our mission
          </h2>
          <p className="text-[22px] leading-snug font-medium text-navy-900">
            Help every buyer in Kenya know the real history of a car before they pay a deposit —
            using records that can be checked, and saying plainly when records are missing.
          </p>
        </section>
      </PageHeader>

      <Section id="principles" title="How every report is written">
        <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {PRINCIPLES.map(({ title, body, Icon }) => (
            <li key={title} className="flex gap-4 border-t border-border pt-5">
              <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-blue-600" />
              <div className="flex flex-col gap-1.5">
                <h3 className="text-lg font-semibold text-navy-900">{title}</h3>
                <p className="text-base leading-relaxed text-ink-600">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="privacy"
        tone="surface"
        title="Data protection"
        intro="This is our privacy note: what we commit to when we handle your data and data about the vehicles you search."
      >
        <ul className="flex max-w-3xl flex-col divide-y divide-border rounded-xl border border-border bg-surface shadow-card">
          {DATA_COMMITMENTS.map((item) => (
            <li key={item} className="px-5 py-4 text-base leading-relaxed text-ink-900 lg:px-6">
              {item}
            </li>
          ))}
        </ul>
        <p className="max-w-3xl text-base text-ink-600">
          To make a request about personal data, or to correct a record about a vehicle you own, use
          the{" "}
          <Link
            href="/contact"
            className="rounded-sm font-medium text-blue-600 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            contact form
          </Link>
          .
        </p>
      </Section>
    </>
  );
}
