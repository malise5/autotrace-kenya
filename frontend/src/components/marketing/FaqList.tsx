"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { FaqItem } from "@/lib/faq";

/** Questions as a single-open accordion; answers stay in the DOM order of the list. */
export function FaqList({ items }: { items: readonly FaqItem[] }) {
  return (
    <Accordion
      type="single"
      collapsible
      className="rounded-xl border border-border bg-surface px-5 shadow-card lg:px-6"
    >
      {items.map((item) => (
        <AccordionItem key={item.q} value={item.q}>
          <AccordionTrigger className="min-h-14 items-center py-4 text-base font-semibold text-navy-900 hover:no-underline focus-visible:ring-blue-600/50 [&>svg]:size-5">
            {item.q}
          </AccordionTrigger>
          <AccordionContent className="max-w-3xl pb-5 text-base leading-relaxed text-ink-600">
            <p>{item.a}</p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
