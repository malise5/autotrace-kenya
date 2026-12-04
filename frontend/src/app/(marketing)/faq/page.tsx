import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/marketing/FaqList";
import { Container, PageHeader } from "@/components/marketing/Section";
import { FAQ_ITEMS, FAQ_TOPICS } from "@/lib/faq";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about chassis numbers and VINs, what a report shows, how risk is classified, payment, privacy, corrections and verifying a printed report.",
};

const slug = (topic: string) => topic.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default function FaqPage() {
  const groups = FAQ_TOPICS.map((topic) => ({
    topic,
    items: FAQ_ITEMS.filter((item) => item.topic === topic),
  })).filter((group) => group.items.length > 0);

  return (
    <>
      <PageHeader
        title="Frequently asked questions"
        intro="What a report contains, what it cannot tell you, and how payment and privacy work."
      />
      <Container className="flex flex-col gap-12 py-14 md:py-20">
        {groups.map((group) => (
          <section
            key={group.topic}
            aria-labelledby={`faq-${slug(group.topic)}`}
            className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] lg:gap-10"
          >
            <h2
              id={`faq-${slug(group.topic)}`}
              className="text-[22px] font-semibold text-navy-900 lg:pt-4"
            >
              {group.topic}
            </h2>
            <FaqList items={group.items} />
          </section>
        ))}
        <div className="grid lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] lg:gap-10">
          <p className="text-base text-ink-600 lg:col-start-2">
            Still have a question?{" "}
            <Link
              href="/contact"
              className="rounded-sm font-medium text-blue-600 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Contact us
            </Link>
            .
          </p>
        </div>
      </Container>
    </>
  );
}
