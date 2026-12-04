import type { Metadata } from "next";
import { ContactForm, type ContactTopic } from "@/components/marketing/ContactForm";
import { Container, PageHeader } from "@/components/marketing/Section";
import { CONTACT_TOPICS } from "@/lib/api/schemas";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact AutoTrace about a report, a data correction, a partnership or a dealer account.",
};

const NOTES = [
  {
    title: "Correcting a record",
    body: 'Choose "Data correction" and include the report ID, the record you believe is wrong and what supports the correction. We review the record with its source. If it changes, a new report is issued and the older report shows that a newer one exists.',
  },
  {
    title: "Dealer accounts",
    body: "Tell us roughly how many vehicles you check each month and where you sell from.",
  },
  {
    title: "Your data",
    body: "Under Kenya's Data Protection Act, 2019 you have rights over personal data about you, including access and correction. Contact us to make a request.",
  },
];

type Props = { searchParams?: Promise<{ topic?: string | string[] }> };

function topicFrom(value: string | string[] | undefined): ContactTopic | undefined {
  return CONTACT_TOPICS.find((topic) => topic === value);
}

export default async function ContactPage({ searchParams }: Props = {}) {
  const params = (await searchParams) ?? {};
  return (
    <>
      <PageHeader
        title="Contact us"
        intro="Questions about a report, a record that looks wrong, or an account for your yard."
      />
      <Container className="grid gap-10 py-14 md:py-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16">
        <section aria-labelledby="contact-form-heading" className="flex flex-col gap-6">
          <h2 id="contact-form-heading" className="text-[22px] font-semibold text-navy-900">
            Send a message
          </h2>
          <div className="rounded-xl border border-border bg-surface p-5 shadow-card lg:p-8">
            <ContactForm defaultTopic={topicFrom(params.topic)} />
          </div>
        </section>
        <aside aria-label="Before you write" className="flex flex-col gap-6 lg:pt-14">
          {NOTES.map((note) => (
            <div key={note.title} className="flex flex-col gap-1.5 border-t border-border pt-5">
              <h3 className="text-base font-semibold text-navy-900">{note.title}</h3>
              <p className="text-base leading-relaxed text-ink-600">{note.body}</p>
            </div>
          ))}
        </aside>
      </Container>
    </>
  );
}
